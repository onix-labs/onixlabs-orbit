import type { AccountId } from '@shared/accounts/account-id';
import { isLocalDraftId } from '@shared/mail/is-local-draft-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { LocalDraftId } from '@shared/mail/local-draft-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { outgoingMailSchema } from '@shared/mail/outgoing-mail-schema';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * The messages being written, kept on this computer as they are typed (`mail_local_drafts`), so
 * quitting or a crash loses nothing. Each is gone once it is sent or discarded.
 */
export class LocalDraftStore {
  public constructor(private readonly database: Database) {}

  /**
   * Keeps what is written now. Staged files are left out: they live only until Orbit closes.
   * @param localId The message's id here.
   * @param remoteId Its draft in the account, if it has one.
   * @param mail What is written.
   * @param savedAt When, in milliseconds since the epoch.
   */
  public async save(
    localId: LocalDraftId,
    remoteId: MailMessageId | undefined,
    mail: OutgoingMail,
    savedAt: number,
  ): Promise<void> {
    const kept: OutgoingMail = {
      ...mail,
      attachments: undefined,
      inlineImages: undefined,
      draftLocalId: undefined,
      draftRemoteId: undefined,
    };
    await this.database.transaction([
      {
        sql: `INSERT INTO mail_local_drafts (local_id, account_id, mail_json, remote_id, saved_at) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT (local_id) DO UPDATE SET account_id = excluded.account_id, mail_json = excluded.mail_json,
                remote_id = COALESCE(excluded.remote_id, remote_id), saved_at = excluded.saved_at`,
        parameters: [localId, mail.accountId, JSON.stringify(kept), remoteId ?? null, savedAt],
      },
    ]);
  }

  public async setRemoteId(localId: LocalDraftId, remoteId: MailMessageId): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE mail_local_drafts SET remote_id = ? WHERE local_id = ?', parameters: [remoteId, localId] },
    ]);
  }

  public async remoteIdOf(localId: LocalDraftId): Promise<MailMessageId | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT remote_id AS remoteId FROM mail_local_drafts WHERE local_id = ?',
      [localId],
    );
    const remoteId: unknown = rows[0]?.['remoteId'];
    return isMailMessageId(remoteId) ? remoteId : undefined;
  }

  /** Every message kept, newest first; any that no longer reads as one is left out. */
  public async list(): Promise<ReadonlyArray<UnsentDraft>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT local_id AS localId, mail_json AS mail, remote_id AS remoteId, saved_at AS savedAt
       FROM mail_local_drafts ORDER BY saved_at DESC LIMIT 50`,
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<UnsentDraft> => {
      const localId: unknown = row['localId'];
      const remoteId: unknown = row['remoteId'];
      const savedAt: unknown = row['savedAt'];
      const mail: OutgoingMail | undefined = this.parse(row['mail']);
      if (!isLocalDraftId(localId) || typeof savedAt !== 'number' || mail === undefined) {
        return [];
      }
      return [
        {
          localId,
          ...(isMailMessageId(remoteId) ? { remoteId } : {}),
          mail,
          savedAt: new Date(savedAt).toISOString(),
        },
      ];
    });
  }

  public async delete(localId: LocalDraftId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_local_drafts WHERE local_id = ?', parameters: [localId] },
    ]);
  }

  public async forgetAccount(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_local_drafts WHERE account_id = ?', parameters: [accountId] },
    ]);
  }

  private parse(value: unknown): OutgoingMail | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }
    try {
      const result: ZodSafeParseResult<OutgoingMail> = outgoingMailSchema.safeParse(JSON.parse(value));
      return result.success ? result.data : undefined;
    } catch {
      return undefined;
    }
  }
}
