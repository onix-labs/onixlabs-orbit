import type { CalendarEventId } from '../models/calendar-event-id';
import type { EditScope } from '../models/edit-scope';

/**
 * Deletes an event, a whole series, or one occurrence of a series.
 */
export interface DeleteEventRequest {
  readonly eventId: CalendarEventId;
  readonly scope: EditScope;
  readonly occurrenceStart?: string | undefined;
  /** For a meeting the user organises: whether the attendees are told it is cancelled. `undefined` tells them. */
  readonly notifyAttendees?: boolean | undefined;
}
