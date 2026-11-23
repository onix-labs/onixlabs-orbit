import { allDayDueTime } from './all-day-due-time';
import { TimedReminderDefault } from './timed-reminder-default';
import type { TodoReminderSettings } from './todo-reminder-settings';

/**
 * Until the user chooses otherwise: a reminder at the due time, and nine in the morning for a
 * to-do due on a day, which is when such a to-do already counts as due.
 */
export const defaultTodoReminderSettings: TodoReminderSettings = {
  timed: TimedReminderDefault.AtTime,
  allDayTime: allDayDueTime,
};
