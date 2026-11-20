import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { EditScope } from '@shared/calendar/models/edit-scope';

import type { EventRecord } from '../storage/event-record';

/**
 * A change for a provider to save: the event as Orbit now has it, and everything the provider
 * needs to find the server's copy.
 */
export interface RemoteWrite {
  readonly event: CalendarEvent;
  /** Every row with the event's UID in the calendar: CalDAV writes a series as one object. */
  readonly series: ReadonlyArray<EventRecord>;
  readonly remoteId?: string | undefined;
  readonly etag?: string | undefined;
  readonly seriesRemoteId?: string | undefined;
  readonly rawIcs?: string | undefined;
  readonly scope: EditScope;
  /** The occurrence's start before it was moved, for a change to a whole Graph series. */
  readonly originalStart?: string | undefined;
}
