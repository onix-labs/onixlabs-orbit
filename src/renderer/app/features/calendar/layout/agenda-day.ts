import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * One day of the agenda, with what happens on it.
 */
export interface AgendaDay {
  readonly key: string;
  readonly date: CivilDate;
  readonly heading: string;
  readonly isToday: boolean;
  readonly occurrences: ReadonlyArray<CalendarOccurrence>;
}
