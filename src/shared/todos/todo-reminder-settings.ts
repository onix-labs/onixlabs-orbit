import type { TimedReminderDefault } from './timed-reminder-default';

/**
 * The reminders to-dos get by default. Kept in the to-dos part's own table.
 */
export interface TodoReminderSettings {
  /** For a to-do due at a time. */
  readonly timed: TimedReminderDefault;
  /**
   * For a to-do due on a day with no time: the time of day (`HH:MM`) it reminds that morning, or
   * `undefined` for no reminder. Also when Snooze › Tomorrow brings a reminder back.
   */
  readonly allDayTime: string | undefined;
}
