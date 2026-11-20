import { defaultSearchSettings } from '@shared/browser/default-search-settings';
import type { SearchSettings } from '@shared/browser/search-settings';
import { searchSettingsSchema } from '@shared/browser/search-settings-schema';
import { searchUrlOf } from '@shared/browser/search-url-of';

import type { AppLogger } from '../../logging/app-logger';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';

/**
 * How the browser searches, as one checked JSON row in the browser's own table and in memory, so
 * each search and keystroke reads it without waiting. Unreadable settings fall back to the defaults.
 */
export class SearchSettingsStore {
  private current: SearchSettings = defaultSearchSettings;

  public constructor(
    private readonly database: Database,
    private readonly logger: AppLogger,
  ) {}

  public get settings(): SearchSettings {
    return this.current;
  }

  /** The search page in use, with `%s` where the words go. */
  public searchUrl(): string {
    return searchUrlOf(this.current);
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT state FROM browser_search_settings WHERE id = 1',
      [],
    );
    const [row] = rows;
    if (row === undefined) {
      return;
    }
    try {
      this.current = searchSettingsSchema.parse(JSON.parse(textOf(row, 'state')));
    } catch (error: unknown) {
      this.logger.warn('browser', 'The search settings could not be read; using the defaults.', error);
    }
  }

  /**
   * Keeps new settings, checked again here.
   * @param settings The settings.
   * @returns Returns the settings kept.
   */
  public async update(settings: SearchSettings): Promise<SearchSettings> {
    const checked: SearchSettings = searchSettingsSchema.parse(settings);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_search_settings (id, state) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET state = excluded.state',
        parameters: [JSON.stringify(checked)],
      },
    ]);
    this.current = checked;
    return checked;
  }
}
