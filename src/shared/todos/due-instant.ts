import { allDayDueTime } from './all-day-due-time';
import type { TodoDue } from './todo-due';
import { zonedTimeToInstant } from './zoned-time-to-instant';

/**
 * The instant a to-do becomes due.
 * @param due When it is due.
 * @returns Returns the instant.
 */
export function dueInstant(due: TodoDue): Date {
  return zonedTimeToInstant(due.date, due.time ?? allDayDueTime, due.time === undefined ? undefined : due.timeZone);
}
