import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * The input of `calendar.delete-event`.
 */
export interface DeleteEventInput {
  readonly eventId: CalendarEventId;
  readonly occurrenceStart?: string | undefined;
}
