import type { AccountId } from '@shared/accounts/account-id';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';
import { mailServerSettingsSchema } from '@shared/mail/mail-server-settings-schema';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * Where each mail-server account's mail is (never its password, which is in the keychain).
 */
export class MailServerSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(accountId: AccountId): Promise<MailServerSettings | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT settings_json FROM mail_servers WHERE account_id = ?',
      [accountId],
    );
    const json: unknown = rows[0]?.['settings_json'];
    if (typeof json !== 'string') {
      return undefined;
    }
    let value: unknown;
    try {
      value = JSON.parse(json);
    } catch {
      return undefined;
    }
    const checked: ZodSafeParseResult<MailServerSettings> = mailServerSettingsSchema.safeParse(value);
    return checked.success ? checked.data : undefined;
  }

  public async save(accountId: AccountId, settings: MailServerSettings): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT OR REPLACE INTO mail_servers (account_id, settings_json) VALUES (?, ?)',
        parameters: [accountId, JSON.stringify(mailServerSettingsSchema.parse(settings))],
      },
    ]);
  }

  public async forget(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_servers WHERE account_id = ?', parameters: [accountId] },
    ]);
  }
}
