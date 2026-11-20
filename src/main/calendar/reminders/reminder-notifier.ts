import type { ReminderNotice } from './reminder-notice';

/**
 * Shows reminders to the user: desktop notifications in the app, a list in tests.
 */
export abstract class ReminderNotifier {
  /**
   * Shows a reminder.
   * @param notice The reminder.
   * @param snooze Puts it off for the given minutes when the user asks.
   */
  public abstract show(notice: ReminderNotice, snooze: (minutes: number) => void): void;
}
