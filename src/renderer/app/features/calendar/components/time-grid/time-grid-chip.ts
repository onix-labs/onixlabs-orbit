import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An all-day occurrence in the row above the hours.
 */
export interface TimeGridChip {
  readonly key: string;
  readonly occurrence: CalendarOccurrence;
  readonly colorClass: string;
}
