import { defaultSettings } from '@shared/models/default-settings';
import { orbitSettingsSchema } from '@shared/models/orbit-settings-schema';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';
import type { SettingsChangedListener } from '@shared/ipc/settings-changed-listener';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';

/**
 * The app-wide settings, kept in the database. A stored value that no longer passes its check
 * (after a downgrade, or a hand-edited file) falls back to its default instead of breaking startup.
 */
export class SettingsStore {
  private current: OrbitSettings = defaultSettings;
  private readonly listeners: Set<SettingsChangedListener> = new Set<SettingsChangedListener>();

  public constructor(private readonly database: Database) {}

  public get settings(): OrbitSettings {
    return this.current;
  }

  public async load(): Promise<OrbitSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT key, value FROM settings', []);
    let settings: OrbitSettings = defaultSettings;
    for (const row of rows) {
      settings = this.withStoredValue(settings, row['key'], row['value']);
    }
    this.current = settings;
    return settings;
  }

  public async update(update: SettingsUpdate): Promise<OrbitSettings> {
    const next: OrbitSettings = orbitSettingsSchema.parse({ ...this.current, ...this.definedFieldsOf(update) });
    const statements: Array<SqliteStatement> = Object.entries(next).map(
      ([key, value]: [string, unknown]): SqliteStatement => ({
        sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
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

  public onChanged(listener: SettingsChangedListener): void {
    this.listeners.add(listener);
  }

  private withStoredValue(settings: OrbitSettings, key: unknown, value: unknown): OrbitSettings {
    if (typeof key !== 'string' || typeof value !== 'string' || !Object.hasOwn(defaultSettings, key)) {
      return settings;
    }
    try {
      const parsed: unknown = JSON.parse(value);
      const candidate: unknown = { ...settings, [key]: parsed };
      const result: ZodSafeParseResult<OrbitSettings> = orbitSettingsSchema.safeParse(candidate);
      return result.success ? result.data : settings;
    } catch {
      return settings;
    }
  }

  private definedFieldsOf(update: SettingsUpdate): Partial<OrbitSettings> {
    return Object.fromEntries(
      Object.entries(update).filter(([, value]: [string, unknown]): boolean => value !== undefined),
    );
  }
}
