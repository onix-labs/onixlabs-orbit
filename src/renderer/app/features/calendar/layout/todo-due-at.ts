import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoDue } from '@shared/calendar/models/calendar-todo-due';
import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import { todoTimeZone } from './todo-time-zone';

/**
 * A to-do's due day and time once dragged to an instant on the time grid, written on the to-do's
 * own clock, so its zone stays as it was.
 * @param todo The to-do.
 * @param instant Where it was dropped, as milliseconds since the epoch.
 * @returns Returns its new due day and time.
 */
export function todoDueAt(todo: CalendarTodo, instant: number): CalendarTodoDue {
  const wall: CivilDateTime = zonedParts(instant, todoTimeZone(todo));
  const time: string = `${String(wall.hour).padStart(2, '0')}:${String(wall.minute).padStart(2, '0')}`;
  return todo.due.timeZone === undefined
    ? { date: formatCivilDate(wall), time }
    : { date: formatCivilDate(wall), time, timeZone: todo.due.timeZone };
}
