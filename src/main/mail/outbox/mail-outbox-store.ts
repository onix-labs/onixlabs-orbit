import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { OutboxEntry } from './outbox-entry';
import { OutboxKind } from './outbox-kind';
import type { QueuedBulk } from './queued-bulk';
import { queuedBulkSchema } from './queued-bulk-schema';
import type { QueuedSend } from './queued-send';
import { queuedSendSchema } from './queued-send-schema';

/**
 * Changes made to mail while offline, kept on disk in the order they were made, so a quit loses
 * none of them. Modelled on the calendar's outbox.
 */
export class MailOutboxStore {
  public constructor(
    private readonly database: Database,
    private readonly now: () => number,
  ) {}

  /**
   * Keeps a message to send.
   * @param accountId Its account.
   * @param payload The message and its files.
   * @param notBefore When it may go (for Undo or Send Later), in milliseconds; now when left out.
   * @returns Returns its id in the outbox.
   */
  public async addSend(accountId: AccountId, payload: QueuedSend, notBefore?: number): Promise<number> {
    return this.add(accountId, OutboxKind.Send, payload, notBefore);
  }

  public async addBulk(accountId: AccountId, payload: QueuedBulk): Promise<void> {
    await this.add(accountId, OutboxKind.Bulk, payload, undefined);
  }

  /**
   * Takes a waiting message out, if it is still there and not yet due.
   * @param id Its id.
   * @param now The time.
   * @returns Returns the message, or `undefined` when it went or was never there.
   */
  public async takeHeld(id: number, now: number): Promise<OutboxEntry | undefined> {
    const entry: OutboxEntry | undefined = (await this.list()).find(
      (candidate: OutboxEntry): boolean =>
        candidate.id === id && candidate.notBefore !== undefined && candidate.notBefore > now,
    );
    if (entry !== undefined) {
      await this.remove(id);
    }
    return entry;
  }

  /** When the next held message is due, if one is waiting. */
  public async nextDue(): Promise<number | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT MIN(not_before) AS due FROM mail_outbox WHERE not_before IS NOT NULL',
      [],
    );
    const due: unknown = rows[0]?.['due'];
    return typeof due === 'number' ? due : undefined;
  }

  /** Everything waiting, oldest first; anything unreadable is left out. */
  public async list(): Promise<ReadonlyArray<OutboxEntry>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, account_id, kind, payload, attempts, not_before FROM mail_outbox ORDER BY id',
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<OutboxEntry> => {
      const entry: OutboxEntry | undefined = this.entryOf(row);
      return entry === undefined ? [] : [entry];
    });
  }

  /**
   * Changes that wait for the connection, not those held for Undo or to send later.
   * @param now The time.
   * @returns Returns how many.
   */
  public async countWaiting(now: number): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COUNT(*) AS count FROM mail_outbox WHERE not_before IS NULL OR not_before <= ?',
      [now],
    );
    return Number(rows[0]?.['count'] ?? 0);
  }

  public async count(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT COUNT(*) AS count FROM mail_outbox', []);
    return Number(rows[0]?.['count'] ?? 0);
  }

  public async remove(id: number): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM mail_outbox WHERE id = ?', parameters: [id] }]);
  }

  public async recordAttempt(id: number, error: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE mail_outbox SET attempts = attempts + 1, last_error = ? WHERE id = ?',
        parameters: [error.slice(0, 500), id],
      },
    ]);
  }

  public async forgetAccount(accountId: AccountId): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM mail_outbox WHERE account_id = ?', parameters: [accountId] }]);
  }

  private async add(
    accountId: AccountId,
    kind: OutboxKind,
    payload: QueuedSend | QueuedBulk,
    notBefore: number | undefined,
  ): Promise<number> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_outbox (account_id, kind, payload, created_at, not_before) VALUES (?, ?, ?, ?, ?)',
        parameters: [accountId, kind, JSON.stringify(payload), this.now(), notBefore ?? null],
      },
    ]);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT MAX(id) AS id FROM mail_outbox', []);
    return Number(rows[0]?.['id'] ?? 0);
  }

  private entryOf(row: SqliteRow): OutboxEntry | undefined {
    const accountId: unknown = row['account_id'];
    if (!isAccountId(accountId)) {
      return undefined;
    }
    let payload: unknown;
    try {
      payload = JSON.parse(String(row['payload']));
    } catch {
      return undefined;
    }
    const id: number = Number(row['id']);
    const attempts: number = Number(row['attempts']);
    const notBefore: number | undefined = typeof row['not_before'] === 'number' ? row['not_before'] : undefined;
    if (row['kind'] === OutboxKind.Send) {
      const send: ZodSafeParseResult<QueuedSend> = queuedSendSchema.safeParse(payload);
      return send.success
        ? { id, accountId, kind: OutboxKind.Send, payload: send.data, attempts, notBefore }
        : undefined;
    }
    if (row['kind'] === OutboxKind.Bulk) {
      const bulk: ZodSafeParseResult<QueuedBulk> = queuedBulkSchema.safeParse(payload);
      return bulk.success
        ? { id, accountId, kind: OutboxKind.Bulk, payload: bulk.data, attempts, notBefore }
        : undefined;
    }
    return undefined;
  }
}
