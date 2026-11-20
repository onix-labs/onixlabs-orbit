import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * One day of the month grid.
 */
export interface MonthCell {
  readonly key: string;
  readonly date: CivilDate;
  readonly isInMonth: boolean;
  readonly isToday: boolean;
  readonly occurrences: ReadonlyArray<CalendarOccurrence>;
}
