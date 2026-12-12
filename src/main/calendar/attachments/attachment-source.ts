import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';

/**
 * Where an event's attachments come from: the event, or its account.
 */
export interface AttachmentSource {
  listAttachments(eventId: CalendarEventId): Promise<ReadonlyArray<EventAttachment>>;
  fetchAttachment(eventId: CalendarEventId, attachmentId: string): Promise<Uint8Array | undefined>;
}
