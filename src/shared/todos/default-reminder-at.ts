import { dueInstant } from './due-instant';
import { TimedReminderDefault } from './timed-reminder-default';
import type { TodoDue } from './todo-due';
import type { TodoReminderSettings } from './todo-reminder-settings';
import { zonedTimeToInstant } from './zoned-time-to-instant';

const tenMinutes: number = 10 * 60_000;

/**
 * The reminder a to-do due at `due` gets by default.
 * @param due When it is due, or `undefined`.
 * @param settings The default reminders.
 * @returns Returns the reminder as an ISO 8601 instant, or `undefined` for none.
 */
export function defaultReminderAt(due: TodoDue | undefined, settings: TodoReminderSettings): string | undefined {
  if (due === undefined) {
    return undefined;
  }
  if (due.time === undefined) {
    return settings.allDayTime === undefined
      ? undefined
      : zonedTimeToInstant(due.date, settings.allDayTime, undefined).toISOString();
  }
  const at: number = dueInstant(due).getTime();
  switch (settings.timed) {
    case TimedReminderDefault.AtTime:
      return new Date(at).toISOString();
    case TimedReminderDefault.TenMinutesBefore:
      return new Date(at - tenMinutes).toISOString();
    case TimedReminderDefault.None:
      return undefined;
  }
}
