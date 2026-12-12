import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An occurrence the user dragged to new times, or stretched at one end; with ⌥ held, a copy at the
 * new times instead. All-day events stay all-day and timed ones timed.
 */
export interface OccurrenceMove {
  readonly occurrence: CalendarOccurrence;
  /** An ISO instant, or a `YYYY-MM-DD` date for an all-day event. */
  readonly start: string;
  /** Exclusive: an ISO instant, or for an all-day event the day after the last. */
  readonly end: string;
  readonly isCopy: boolean;
}
