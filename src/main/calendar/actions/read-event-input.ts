import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * The input of `calendar.read-event`.
 */
export interface ReadEventInput {
  readonly eventId: CalendarEventId;
  /** For a repeating event: the occurrence to read, by its original start; the series when omitted. */
  readonly occurrenceStart?: string | undefined;
}
