import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsListener } from '@shared/downloads/download-settings-listener';
import { downloadSettingsSchema } from '@shared/downloads/download-settings-schema';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';

/**
 * The download settings, in the part's own `download_settings` table. A stored value that no longer
 * passes its check falls back to its default.
 */
export class DownloadSettingsStore {
  private readonly defaults: DownloadSettings;
  private current: DownloadSettings;
  private readonly listeners: Set<DownloadSettingsListener> = new Set<DownloadSettingsListener>();

  /**
   * @param database The database.
   * @param defaultFolder The system's downloads folder, used until the user picks another.
   */
  public constructor(
    private readonly database: Database,
    defaultFolder: string,
  ) {
    this.defaults = { folder: defaultFolder, askWhereToSave: false, openSafeFilesWhenDone: false };
    this.current = this.defaults;
  }

  public get settings(): DownloadSettings {
    return this.current;
  }

  public async load(): Promise<DownloadSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT key, value FROM download_settings', []);
    let settings: DownloadSettings = this.defaults;
    for (const row of rows) {
      settings = this.withStoredValue(settings, row['key'], row['value']);
    }
    this.current = settings;
    return settings;
  }

  public async update(update: DownloadSettingsUpdate): Promise<DownloadSettings> {
    return this.save({
      ...this.current,
      askWhereToSave: update.askWhereToSave ?? this.current.askWhereToSave,
      openSafeFilesWhenDone: update.openSafeFilesWhenDone ?? this.current.openSafeFilesWhenDone,
    });
  }

  /** Changes the folder. Only ever called with a folder the user picked in the system's picker. */
  public async setFolder(folder: string): Promise<DownloadSettings> {
    return this.save({ ...this.current, folder });
  }

  public onChanged(listener: DownloadSettingsListener): void {
    this.listeners.add(listener);
  }

  private async save(candidate: DownloadSettings): Promise<DownloadSettings> {
    const next: DownloadSettings = downloadSettingsSchema.parse(candidate);
    const statements: Array<SqliteStatement> = Object.entries(next).map(
      ([key, value]: [string, unknown]): SqliteStatement => ({
        sql: 'INSERT INTO download_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [key, JSON.stringify(value)],
      }),
    );
    await this.database.transaction(statements);
    this.current = next;
    for (const listener of this.listeners) {
      listener(next);
    }
    return next;
  }

  private withStoredValue(settings: DownloadSettings, key: unknown, value: unknown): DownloadSettings {
    if (typeof key !== 'string' || typeof value !== 'string' || !Object.hasOwn(this.defaults, key)) {
      return settings;
    }
    try {
      const parsed: unknown = JSON.parse(value);
      const result: ZodSafeParseResult<DownloadSettings> = downloadSettingsSchema.safeParse({
        ...settings,
        [key]: parsed,
      });
      return result.success ? result.data : settings;
    } catch {
      return settings;
    }
  }
}
