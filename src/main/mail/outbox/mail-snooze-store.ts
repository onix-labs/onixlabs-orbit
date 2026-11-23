import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SnoozeRecord } from './snooze-record';

/**
 * Messages snoozed, kept on this computer so a snooze outlives a quit.
 */
export class MailSnoozeStore {
  public constructor(private readonly database: Database) {}

  public async add(record: SnoozeRecord): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT OR REPLACE INTO mail_snoozes (account_id, message_id, until, subject, sender) VALUES (?, ?, ?, ?, ?)',
        parameters: [
          record.accountId,
          record.messageId,
          record.until,
          record.subject.slice(0, 4096),
          record.sender.slice(0, 1024),
        ],
      },
    ]);
  }

  /** Every snooze, soonest back first. */
  public async list(): Promise<ReadonlyArray<SnoozeRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT account_id, message_id, until, subject, sender FROM mail_snoozes ORDER BY until',
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<SnoozeRecord> => {
      const accountId: unknown = row['account_id'];
      const messageId: unknown = row['message_id'];
      return isAccountId(accountId) && isMailMessageId(messageId)
        ? [
            {
              accountId,
              messageId,
              until: Number(row['until']),
              subject: String(row['subject']),
              sender: String(row['sender']),
            },
          ]
        : [];
    });
  }

  public async remove(accountId: AccountId, messageId: MailMessageId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_snoozes WHERE account_id = ? AND message_id = ?', parameters: [accountId, messageId] },
    ]);
  }

  public async forgetAccount(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_snoozes WHERE account_id = ?', parameters: [accountId] },
    ]);
  }
}
