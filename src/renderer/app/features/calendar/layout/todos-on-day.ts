import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';

import { placeTodo } from './place-todo';
import type { PlacedTodo } from './placed-todo';

/**
 * The to-dos due on a day in the calendar's zone: those due on the day first, then by time.
 * @param todos The due to-dos.
 * @param day The day.
 * @param timeZone The zone the calendar is shown in.
 * @returns Returns them, placed.
 */
export function todosOnDay(
  todos: ReadonlyArray<CalendarTodo>,
  day: CivilDate,
  timeZone: string,
): ReadonlyArray<PlacedTodo> {
  return todos
    .map((todo: CalendarTodo): PlacedTodo | undefined => placeTodo(todo, timeZone))
    .filter(
      (placed: PlacedTodo | undefined): placed is PlacedTodo =>
        placed !== undefined && compareCivilDates(placed.date, day) === 0,
    )
    .sort((left: PlacedTodo, right: PlacedTodo): number => (left.minute ?? -1) - (right.minute ?? -1));
}
