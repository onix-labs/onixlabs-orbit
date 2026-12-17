import type { EventAttachmentChanges } from '../files/event-attachment-changes';
import type { CalendarEventId } from '../models/calendar-event-id';
import type { EditScope } from '../models/edit-scope';
import type { EventDraft } from '../models/event-draft';

/**
 * Creates an event (no `eventId`) or changes one. For one occurrence of a series, `occurrenceStart`
 * names it and `scope` is `occurrence`.
 */
export interface SaveEventRequest {
  readonly eventId?: CalendarEventId | undefined;
  readonly scope: EditScope;
  readonly occurrenceStart?: string | undefined;
  readonly draft: EventDraft;
  /**
   * For one occurrence of an Outlook or Google series changed with "all events" or "this and
   * following": whether the user changed the series' repeat. Only then is the draft's repeat sent
   * (none stops the series repeating).
   */
  readonly repeatChanged?: boolean | undefined;
  /**
   * For a meeting the user organises: whether the attendees are told of the change. `undefined`
   * tells them, as before.
   */
  readonly notifyAttendees?: boolean | undefined;
  /**
   * Files added in the event window or removed from the event, sent after the event itself
   * (Outlook only; for an occurrence of a series, only with "all events").
   */
  readonly attachments?: EventAttachmentChanges | undefined;
}
