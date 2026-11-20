import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An occurrence the user dragged to a new time, or stretched to a new end.
 */
export interface TimeGridMove {
  readonly occurrence: CalendarOccurrence;
  readonly start: string;
  readonly end: string;
}
