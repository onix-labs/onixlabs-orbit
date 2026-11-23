import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { outgoingMailSchema } from '@shared/mail/outgoing-mail-schema';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { ScheduledRecord } from './scheduled-record';

/**
 * Messages a service holds to send later, as Orbit handed them over.
 */
export class MailScheduledStore {
  public constructor(private readonly database: Database) {}

  public async add(record: ScheduledRecord): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT OR REPLACE INTO mail_scheduled (schedule_id, account_id, send_at, mail_json) VALUES (?, ?, ?, ?)',
        parameters: [record.scheduleId, record.accountId, record.sendAt, JSON.stringify(record.mail)],
      },
    ]);
  }

  /**
   * Those still to go, soonest first; ones long past are forgotten.
   * @param now The time.
   * @returns Returns them.
   */
  public async list(now: number): Promise<ReadonlyArray<ScheduledRecord>> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_scheduled WHERE send_at < ?', parameters: [now - 60 * 60 * 1000] },
    ]);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT schedule_id, account_id, send_at, mail_json FROM mail_scheduled WHERE send_at >= ? ORDER BY send_at',
      [now],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<ScheduledRecord> => {
      const accountId: unknown = row['account_id'];
      let mail: ZodSafeParseResult<OutgoingMail>;
      try {
        mail = outgoingMailSchema.safeParse(JSON.parse(String(row['mail_json'])));
      } catch {
        return [];
      }
      return isAccountId(accountId) && mail.success
        ? [{ scheduleId: String(row['schedule_id']), accountId, sendAt: Number(row['send_at']), mail: mail.data }]
        : [];
    });
  }

  public async remove(scheduleId: string): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_scheduled WHERE schedule_id = ?', parameters: [scheduleId] },
    ]);
  }

  public async forgetAccount(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_scheduled WHERE account_id = ?', parameters: [accountId] },
    ]);
  }
}
