import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { todoReminderSettingsSchema } from '@shared/todos/todo-reminder-settings-schema';
import { defaultQuickAddShortcut } from '@shared/todos/default-quick-add-shortcut';
import { quickAddShortcutSchema } from '@shared/todos/quick-add-shortcut-schema';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';

const remindersKey: string = 'reminders';
const quickAddShortcutKey: string = 'quick-add-shortcut';

/**
 * The to-dos part's own settings, in `todo_settings`. Read once at start and kept, so creating a
 * to-do never waits on them; a stored value that no longer passes its check falls back to the
 * default.
 */
export class TodoSettingsStore {
  private current: TodoReminderSettings = defaultTodoReminderSettings;
  private shortcut: string = defaultQuickAddShortcut;

  public constructor(private readonly database: Database) {}

  public get reminders(): TodoReminderSettings {
    return this.current;
  }

  /** The shortcut that opens quick add over any app; `''` when turned off. */
  public get quickAddShortcut(): string {
    return this.shortcut;
  }

  public async load(): Promise<TodoReminderSettings> {
    const shortcutRows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT value FROM todo_settings WHERE key = ?',
      [quickAddShortcutKey],
    );
    const shortcut: ZodSafeParseResult<string> = quickAddShortcutSchema.safeParse(shortcutRows[0]?.['value']);
    this.shortcut = shortcut.success ? shortcut.data : defaultQuickAddShortcut;
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM todo_settings WHERE key = ?', [
      remindersKey,
    ]);
    const value: unknown = rows[0]?.['value'];
    if (typeof value === 'string') {
      try {
        const parsed: ZodSafeParseResult<TodoReminderSettings> = todoReminderSettingsSchema.safeParse(
          this.withoutNulls(JSON.parse(value)),
        );
        this.current = parsed.success ? parsed.data : defaultTodoReminderSettings;
      } catch {
        this.current = defaultTodoReminderSettings;
      }
    }
    return this.current;
  }

  public async saveReminders(settings: TodoReminderSettings): Promise<TodoReminderSettings> {
    const checked: TodoReminderSettings = todoReminderSettingsSchema.parse(settings);
    await this.database.transaction([
      {
        sql: 'INSERT INTO todo_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [remindersKey, JSON.stringify({ ...checked, allDayTime: checked.allDayTime ?? null })],
      },
    ]);
    this.current = checked;
    return checked;
  }

  public async saveQuickAddShortcut(shortcut: string): Promise<string> {
    const checked: string = quickAddShortcutSchema.parse(shortcut);
    await this.database.transaction([
      {
        sql: 'INSERT INTO todo_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [quickAddShortcutKey, checked],
      },
    ]);
    this.shortcut = checked;
    return checked;
  }

  // JSON has no `undefined`, so "no reminder" is stored as `null`.
  private withoutNulls(value: unknown): unknown {
    if (typeof value !== 'object' || value === null) {
      return value;
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]: [string, unknown]): [string, unknown] => [
        key,
        entry === null ? undefined : entry,
      ]),
    );
  }
}
