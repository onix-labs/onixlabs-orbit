import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * One event a search found, as the results list it.
 */
export interface SearchEntry {
  readonly key: string;
  readonly occurrence: CalendarOccurrence;
  readonly date: string;
  readonly time: string;
  readonly colorClass: string;
}
