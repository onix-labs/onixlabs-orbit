import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { calendarSettingsSchema } from '@shared/calendar/models/calendar-settings-schema';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const key: string = 'settings';

/**
 * The calendar's own settings, kept in its own table. A stored value that no longer passes its
 * check falls back to the defaults.
 */
export class CalendarSettingsStore {
  private current: CalendarSettings = defaultCalendarSettings;

  public constructor(private readonly database: Database) {}

  public get settings(): CalendarSettings {
    return this.current;
  }

  public async load(): Promise<CalendarSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT value FROM calendar_settings WHERE key = ?',
      [key],
    );
    const value: unknown = rows[0]?.['value'];
    if (typeof value === 'string') {
      try {
        const parsed: ZodSafeParseResult<CalendarSettings> = calendarSettingsSchema.safeParse({
          ...defaultCalendarSettings,
          ...Object(JSON.parse(value)),
        });
        this.current = parsed.success ? parsed.data : defaultCalendarSettings;
      } catch {
        this.current = defaultCalendarSettings;
      }
    }
    return this.current;
  }

  public async save(settings: CalendarSettings): Promise<CalendarSettings> {
    const checked: CalendarSettings = calendarSettingsSchema.parse(settings);
    await this.database.transaction([
      {
        sql: 'INSERT INTO calendar_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [key, JSON.stringify(checked)],
      },
    ]);
    this.current = checked;
    return checked;
  }
}
