import type { CalendarEventId } from '../models/calendar-event-id';

/**
 * Names one attachment of an event, to save a copy of.
 */
export interface SaveAttachmentRequest {
  readonly eventId: CalendarEventId;
  readonly attachmentId: string;
}
