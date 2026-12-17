import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * The event the user is looking at (the one last opened or moved to with the keyboard), as the
 * assistant's "Ask" button attaches it to a question. The main process reads the event itself, so
 * its id, and for a repeating one the date, are enough.
 * @param occurrence The event being looked at, if any.
 * @returns Returns the item to attach, or `undefined` when no event is being looked at.
 */
export function attachedEvent(occurrence: CalendarOccurrence | undefined): AttachedItem | undefined {
  if (occurrence === undefined) {
    return undefined;
  }
  const item: AttachedItem = {
    kind: AttachmentKind.Event,
    id: occurrence.eventId,
    accountId: undefined,
    title: occurrence.title || 'Untitled event',
  };
  return occurrence.occurrenceStart === undefined ? item : { ...item, occurrenceStart: occurrence.occurrenceStart };
}
