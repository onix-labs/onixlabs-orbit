import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * A right-click on an occurrence in one of the views: which one, and where the pointer was.
 */
export interface OccurrenceMenuRequest {
  readonly occurrence: CalendarOccurrence;
  readonly x: number;
  readonly y: number;
}
