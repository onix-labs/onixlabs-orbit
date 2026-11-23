import type { ComposeSettings } from '@shared/mail/compose-settings';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const replyBelowQuoteKey: string = 'compose.reply-below-quote';

/**
 * How the user likes to write mail, kept in `mail_settings`.
 */
export class ComposeSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(): Promise<ComposeSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM mail_settings WHERE key = ?', [
      replyBelowQuoteKey,
    ]);
    return { isReplyBelowQuote: rows[0]?.['value'] === 'true' };
  }

  public async save(settings: ComposeSettings): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [replyBelowQuoteKey, settings.isReplyBelowQuote ? 'true' : 'false'],
      },
    ]);
  }
}
