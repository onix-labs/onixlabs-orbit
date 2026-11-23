import type { ComposeSettings } from '@shared/mail/compose-settings';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const replyBelowQuoteKey: string = 'compose.reply-below-quote';
const undoSendKey: string = 'compose.undo-send-seconds';

/** Sends go at once until the user turns Undo Send on in Settings. */
const defaultUndoSendSeconds: number = 0;

/**
 * How the user likes to write mail, kept in `mail_settings`.
 */
export class ComposeSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(): Promise<ComposeSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT key, value FROM mail_settings WHERE key IN (?, ?)',
      [replyBelowQuoteKey, undoSendKey],
    );
    const valueOf: (key: string) => unknown = (key: string): unknown =>
      rows.find((row: SqliteRow): boolean => row['key'] === key)?.['value'];
    const undo: number = Number(valueOf(undoSendKey) ?? defaultUndoSendSeconds);
    return {
      isReplyBelowQuote: valueOf(replyBelowQuoteKey) === 'true',
      undoSendSeconds: Number.isInteger(undo) && undo >= 0 && undo <= 60 ? undo : defaultUndoSendSeconds,
    };
  }

  public async save(settings: ComposeSettings): Promise<void> {
    const upsert: string =
      'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value';
    await this.database.transaction([
      { sql: upsert, parameters: [replyBelowQuoteKey, settings.isReplyBelowQuote ? 'true' : 'false'] },
      { sql: upsert, parameters: [undoSendKey, String(settings.undoSendSeconds)] },
    ]);
  }
}
