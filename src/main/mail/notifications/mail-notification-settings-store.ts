import { mailNotificationDefaults } from '@shared/mail/mail-notification-defaults';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';
import { mailNotificationSettingsSchema } from '@shared/mail/mail-notification-settings-schema';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const settingsKey: string = 'notifications';

/**
 * How the user wants to hear of new mail, kept in `mail_settings` as checked JSON. Anything
 * unreadable reads as the defaults.
 */
export class MailNotificationSettingsStore {
  public constructor(private readonly database: Database) {}

  public async read(): Promise<MailNotificationSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM mail_settings WHERE key = ?', [
      settingsKey,
    ]);
    const value: unknown = rows[0]?.['value'];
    if (typeof value !== 'string') {
      return mailNotificationDefaults;
    }
    try {
      const parsed: ReturnType<typeof mailNotificationSettingsSchema.safeParse> =
        mailNotificationSettingsSchema.safeParse({ ...mailNotificationDefaults, ...JSON.parse(value) });
      return parsed.success ? parsed.data : mailNotificationDefaults;
    } catch {
      return mailNotificationDefaults;
    }
  }

  public async save(settings: MailNotificationSettings): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [settingsKey, JSON.stringify(settings)],
      },
    ]);
  }
}
