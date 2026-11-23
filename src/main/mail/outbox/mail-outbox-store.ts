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

  public async addSend(accountId: AccountId, payload: QueuedSend): Promise<void> {
    await this.add(accountId, OutboxKind.Send, payload);
  }

  public async addBulk(accountId: AccountId, payload: QueuedBulk): Promise<void> {
    await this.add(accountId, OutboxKind.Bulk, payload);
  }

  /** Everything waiting, oldest first; anything unreadable is left out. */
  public async list(): Promise<ReadonlyArray<OutboxEntry>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, account_id, kind, payload, attempts FROM mail_outbox ORDER BY id',
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<OutboxEntry> => {
      const entry: OutboxEntry | undefined = this.entryOf(row);
      return entry === undefined ? [] : [entry];
    });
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

  private async add(accountId: AccountId, kind: OutboxKind, payload: QueuedSend | QueuedBulk): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_outbox (account_id, kind, payload, created_at) VALUES (?, ?, ?, ?)',
        parameters: [accountId, kind, JSON.stringify(payload), this.now()],
      },
    ]);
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
    if (row['kind'] === OutboxKind.Send) {
      const send: ZodSafeParseResult<QueuedSend> = queuedSendSchema.safeParse(payload);
      return send.success ? { id, accountId, kind: OutboxKind.Send, payload: send.data, attempts } : undefined;
    }
    if (row['kind'] === OutboxKind.Bulk) {
      const bulk: ZodSafeParseResult<QueuedBulk> = queuedBulkSchema.safeParse(payload);
      return bulk.success ? { id, accountId, kind: OutboxKind.Bulk, payload: bulk.data, attempts } : undefined;
    }
    return undefined;
  }
}
