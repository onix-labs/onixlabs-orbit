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

  /**
   * Shows, once, the reminders missed while Orbit was away (the computer asleep, or Orbit not
   * running), rather than each alone or none at all.
   * @param notices The reminders, earliest first.
   */
  public abstract showMissed(notices: ReadonlyArray<ReminderNotice>): void;
}
