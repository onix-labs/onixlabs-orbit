import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoDue } from '@shared/calendar/models/calendar-todo-due';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { dayNumber } from '@shared/calendar/time/day-number';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { placeTodo } from './place-todo';
import type { PlacedTodo } from './placed-todo';

/**
 * A to-do's due day once dragged to another day of the month, keeping its time: it moves by as
 * many days as it was dragged across, so one due at a time in another zone stays at that time.
 * @param todo The to-do.
 * @param day The day it was dropped on, in the calendar's zone.
 * @param timeZone The zone the calendar is shown in.
 * @returns Returns its new due day, with its time and zone as they were.
 */
export function todoDueOn(todo: CalendarTodo, day: CivilDate, timeZone: string): CalendarTodoDue {
  const placed: PlacedTodo | undefined = placeTodo(todo, timeZone);
  const due: CivilDate | undefined = parseCivilDate(todo.due.date);
  if (placed === undefined || due === undefined) {
    return { ...todo.due, date: formatCivilDate(day) };
  }
  return { ...todo.due, date: formatCivilDate(addDays(due, dayNumber(day) - dayNumber(placed.date))) };
}
