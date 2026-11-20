import type { CalendarEventId } from '../models/calendar-event-id';

/**
 * Names one event.
 */
export interface EventRequest {
  readonly eventId: CalendarEventId;
}
