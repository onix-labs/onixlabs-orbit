import type { CalendarEventId } from '../models/calendar-event-id';

/**
 * Names one attachment of an event, to open.
 */
export interface AttachmentRequest {
  readonly eventId: CalendarEventId;
  readonly attachmentId: string;
  /** The user agreed to open it after being told its name and content disagree. */
  readonly isConfirmed: boolean;
}
