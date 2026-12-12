import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { PlacedTodo } from './placed-todo';

/**
 * One day of the agenda, with what happens on it.
 */
export interface AgendaDay {
  readonly key: string;
  readonly date: CivilDate;
  readonly heading: string;
  readonly isToday: boolean;
  readonly occurrences: ReadonlyArray<CalendarOccurrence>;
  /** The to-dos due on it, while the calendar shows to-dos. */
  readonly todos: ReadonlyArray<PlacedTodo>;
}
