import type { AccountId } from '@shared/accounts/account-id';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import { calDavServerSettingsSchema } from '@shared/calendar/caldav/caldav-server-settings-schema';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * Where each calendar-server account's calendars are (never its password, which is in the keychain).
 */
export class CalDavServerSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(accountId: AccountId): Promise<CalDavServerSettings | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT settings_json FROM caldav_servers WHERE account_id = ?',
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
    const checked: ZodSafeParseResult<CalDavServerSettings> = calDavServerSettingsSchema.safeParse(value);
    return checked.success ? checked.data : undefined;
  }

  public async save(accountId: AccountId, settings: CalDavServerSettings): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT OR REPLACE INTO caldav_servers (account_id, settings_json) VALUES (?, ?)',
        parameters: [accountId, JSON.stringify(calDavServerSettingsSchema.parse(settings))],
      },
    ]);
  }

  public async forget(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM caldav_servers WHERE account_id = ?', parameters: [accountId] },
    ]);
  }
}
