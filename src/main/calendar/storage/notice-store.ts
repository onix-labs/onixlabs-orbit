import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { ReminderMark } from './reminder-mark';

/**
 * What the calendar has already told the user about: invitations it has announced, and reminders
 * it has shown or been asked to snooze. Kept in the database so a restart does not repeat them.
 */
export class NoticeStore {
  public constructor(private readonly database: Database) {}

  /**
   * Marks an invitation as announced.
   * @param uid The invitation's iCalendar UID.
   * @returns Returns `true` the first time, and `false` when it was already announced.
   */
  public async markInvitationSeen(uid: string): Promise<boolean> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT uid FROM calendar_seen_invitations WHERE uid = ?',
      [uid],
    );
    if (rows.length > 0) {
      return false;
    }
    await this.database.transaction([
      {
        sql: 'INSERT OR IGNORE INTO calendar_seen_invitations (uid, seen_at) VALUES (?, ?)',
        parameters: [uid, new Date().toISOString()],
      },
    ]);
    return true;
  }

  /** What has happened to each reminder: shown, snoozed, missed or dismissed. */
  public async reminders(): Promise<ReadonlyMap<string, ReminderMark>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT reminder_key, fired_at, snoozed_until, was_missed, dismissed_at FROM calendar_reminders',
      [],
    );
    const result: Map<string, ReminderMark> = new Map<string, ReminderMark>();
    for (const row of rows) {
      const snoozed: unknown = row['snoozed_until'];
      const fired: number = Date.parse(String(row['fired_at'] ?? ''));
      const dismissed: unknown = row['dismissed_at'];
      result.set(String(row['reminder_key']), {
        firedAt: Number.isNaN(fired) ? undefined : fired,
        snoozedUntil: typeof snoozed === 'number' ? snoozed : undefined,
        wasMissed: row['was_missed'] === 1,
        dismissedAt: typeof dismissed === 'number' ? dismissed : undefined,
      });
    }
    return result;
  }

  /**
   * Records that a reminder was shown.
   * @param reminderKey The reminder.
   * @param at When.
   * @param wasMissed Whether it came late, in the "while you were away" summary.
   */
  public async markReminderFired(reminderKey: string, at: number, wasMissed: boolean = false): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_reminders (reminder_key, fired_at, snoozed_until, was_missed) VALUES (?, ?, NULL, ?)
          ON CONFLICT (reminder_key) DO UPDATE SET fired_at = excluded.fired_at, snoozed_until = NULL,
            was_missed = excluded.was_missed`,
        parameters: [reminderKey, new Date(at).toISOString(), wasMissed ? 1 : 0],
      },
    ]);
  }

  public async dismissReminder(reminderKey: string, at: number): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_reminders (reminder_key, fired_at, snoozed_until, dismissed_at) VALUES (?, ?, NULL, ?)
          ON CONFLICT (reminder_key) DO UPDATE SET snoozed_until = NULL, dismissed_at = excluded.dismissed_at`,
        parameters: [reminderKey, new Date(at).toISOString(), at],
      },
    ]);
  }

  public async snoozeReminder(reminderKey: string, until: number): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_reminders (reminder_key, fired_at, snoozed_until) VALUES (?, NULL, ?)
          ON CONFLICT (reminder_key) DO UPDATE SET snoozed_until = excluded.snoozed_until, dismissed_at = NULL`,
        parameters: [reminderKey, until],
      },
    ]);
  }

  /** Forgets reminders older than a cutoff, so the table does not grow for ever. */
  public async forgetRemindersBefore(cutoff: number): Promise<void> {
    await this.database.transaction([
      {
        sql: 'DELETE FROM calendar_reminders WHERE fired_at < ? AND (snoozed_until IS NULL OR snoozed_until < ?)',
        parameters: [new Date(cutoff).toISOString(), cutoff],
      },
    ]);
  }
}
