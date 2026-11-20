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
}
