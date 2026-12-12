import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * One event a search found, at the occurrence it shows, with that occurrence's start as an
 * instant to sort by.
 */
export interface SearchHit {
  readonly occurrence: CalendarOccurrence;
  readonly start: number;
}
