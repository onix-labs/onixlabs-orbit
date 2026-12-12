import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { browserPreferencesSchema } from '@shared/browser/browser-preferences-schema';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';

import type { AppLogger } from '../../logging/app-logger';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { BrowserPreferencesChangedListener } from './browser-preferences-changed-listener';
import { textOf } from '../storage/text-of';

/**
 * The browser's preferences, as one checked JSON row (migration 111) and in memory, so each page
 * load reads them without waiting. Unreadable preferences fall back to the defaults, and a row
 * missing a preference added later takes its default.
 */
export class BrowserPreferencesStore {
  private current: BrowserPreferences = defaultBrowserPreferences;
  private readonly listeners: Array<BrowserPreferencesChangedListener> = [];

  public constructor(
    private readonly database: Database,
    private readonly logger: AppLogger,
  ) {}

  public get preferences(): BrowserPreferences {
    return this.current;
  }

  /**
   * Hears each change kept, after it is kept.
   * @param listener Hears it.
   */
  public onChanged(listener: BrowserPreferencesChangedListener): void {
    this.listeners.push(listener);
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT state FROM browser_preferences WHERE id = 1',
      [],
    );
    const [row] = rows;
    if (row === undefined) {
      return;
    }
    try {
      const stored: unknown = JSON.parse(textOf(row, 'state'));
      this.current = browserPreferencesSchema.parse({
        ...defaultBrowserPreferences,
        ...(typeof stored === 'object' && stored !== null ? stored : {}),
      });
    } catch (error: unknown) {
      this.logger.warn('browser', 'The browser’s preferences could not be read; using the defaults.', error);
    }
  }

  /**
   * Keeps new preferences, checked again here.
   * @param preferences The preferences.
   * @returns Returns the preferences kept.
   */
  public async update(preferences: BrowserPreferences): Promise<BrowserPreferences> {
    const checked: BrowserPreferences = browserPreferencesSchema.parse(preferences);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_preferences (id, state) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET state = excluded.state',
        parameters: [JSON.stringify(checked)],
      },
    ]);
    this.current = checked;
    for (const listener of this.listeners) {
      listener(checked);
    }
    return checked;
  }
}
