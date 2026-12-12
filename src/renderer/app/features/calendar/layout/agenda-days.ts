import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';

import type { AgendaDay } from './agenda-day';
import { formatDate } from './format-date';
import { occurrencesOnDay } from './occurrences-on-day';
import { todosOnDay } from './todos-on-day';

/**
 * The agenda: every day in the range that has something on it.
 * @param days The range's days.
 * @param today Today.
 * @param occurrences The occurrences.
 * @param timeZone The user's zone.
 * @param todos The to-dos due in the range, if the calendar shows them.
 * @returns Returns the days that are not empty.
 */
export function agendaDays(
  days: ReadonlyArray<CivilDate>,
  today: CivilDate,
  occurrences: ReadonlyArray<CalendarOccurrence>,
  timeZone: string,
  todos: ReadonlyArray<CalendarTodo> = [],
): ReadonlyArray<AgendaDay> {
  return days
    .map((date: CivilDate): AgendaDay => ({
      key: formatCivilDate(date),
      date,
      heading: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
      isToday: compareCivilDates(date, today) === 0,
      occurrences: occurrencesOnDay(occurrences, date, timeZone),
      todos: todosOnDay(todos, date, timeZone),
    }))
    .filter((day: AgendaDay): boolean => day.occurrences.length > 0 || day.todos.length > 0);
}
