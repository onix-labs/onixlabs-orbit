import type { CalendarEvent } from '../models/calendar-event';

/**
 * One occurrence found by {@link expandEvents}: the event it comes from, and when it happens.
 */
export interface ExpandedOccurrence {
  readonly event: CalendarEvent;
  readonly start: string;
  readonly end: string;
  /** For an occurrence of a series (or a changed one): its original start. */
  readonly occurrenceStart?: string | undefined;
}
