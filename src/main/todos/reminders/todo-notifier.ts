import type { TodoNoticeActions } from './todo-notice-actions';
import type { TodoReminderNotice } from './todo-reminder-notice';
import type { TodoReminderSummary } from './todo-reminder-summary';

/**
 * Shows reminders as desktop notifications, behind an abstraction so reminders are tested without
 * Electron.
 */
export abstract class TodoNotifier {
  /**
   * Shows a reminder with Complete and Snooze buttons.
   * @param notice What to show.
   * @param actions What its buttons, and a click on it, do.
   */
  public abstract show(notice: TodoReminderNotice, actions: TodoNoticeActions): void;

  /**
   * Shows the reminders missed while Orbit wasn't running or the computer slept, as one notice.
   * @param summary What to show.
   * @param open Opens the to-dos when the notice is clicked.
   */
  public abstract showSummary(summary: TodoReminderSummary, open: () => void): void;
}
