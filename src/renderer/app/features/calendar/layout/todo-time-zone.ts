import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { isTimeZone } from '@shared/calendar/time/is-time-zone';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';

/**
 * The zone a to-do's due time is in: its own, or the computer's when it names none.
 * @param todo The to-do.
 * @returns Returns an IANA time zone.
 */
export function todoTimeZone(todo: CalendarTodo): string {
  return todo.due.timeZone !== undefined && isTimeZone(todo.due.timeZone) ? todo.due.timeZone : systemTimeZone();
}
