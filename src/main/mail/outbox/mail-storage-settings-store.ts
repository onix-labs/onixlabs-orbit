import { defaultDownloadLimitMegabytes } from '@shared/mail/default-download-limit-megabytes';
import type { StorageLimitRequest } from '@shared/mail/storage-limit-request';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const limitKey: string = 'downloads.limit-mb';

/**
 * The limit on downloaded mail, kept in `mail_settings`.
 */
export class MailStorageSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(): Promise<StorageLimitRequest> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM mail_settings WHERE key = ?', [
      limitKey,
    ]);
    const value: number = Number(rows[0]?.['value']);
    return { limitMegabytes: Number.isInteger(value) && value >= 50 ? value : defaultDownloadLimitMegabytes };
  }

  public async save(settings: StorageLimitRequest): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [limitKey, String(settings.limitMegabytes)],
      },
    ]);
  }
}
