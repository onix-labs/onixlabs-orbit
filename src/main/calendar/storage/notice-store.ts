import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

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

  /** The reminders already shown, and those snoozed until a later time. */
  public async reminders(): Promise<ReadonlyMap<string, number | undefined>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT reminder_key, fired_at, snoozed_until FROM calendar_reminders',
      [],
    );
    const result: Map<string, number | undefined> = new Map<string, number | undefined>();
    for (const row of rows) {
      const snoozed: unknown = row['snoozed_until'];
      result.set(String(row['reminder_key']), typeof snoozed === 'number' ? snoozed : undefined);
    }
    return result;
  }

  public async markReminderFired(reminderKey: string, at: number): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_reminders (reminder_key, fired_at, snoozed_until) VALUES (?, ?, NULL)
          ON CONFLICT (reminder_key) DO UPDATE SET fired_at = excluded.fired_at, snoozed_until = NULL`,
        parameters: [reminderKey, new Date(at).toISOString()],
      },
    ]);
  }

  public async snoozeReminder(reminderKey: string, until: number): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_reminders (reminder_key, fired_at, snoozed_until) VALUES (?, NULL, ?)
          ON CONFLICT (reminder_key) DO UPDATE SET snoozed_until = excluded.snoozed_until`,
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
