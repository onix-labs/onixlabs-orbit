import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { EditScope } from '@shared/calendar/models/edit-scope';

import type { EventRecord } from '../storage/event-record';
import type { EventField } from '../storage/event-field';
import type { RepeatChange } from '../storage/repeat-change';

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
  /**
   * Present only when the user changed how the event repeats. An update without it leaves the
   * server's repeat as it is; a new event is sent with its own rule.
   */
  readonly repeat?: RepeatChange | undefined;
  /** For an update: the parts that changed, the only ones sent; `undefined` sends them all. */
  readonly fields?: ReadonlyArray<EventField> | undefined;
  /** Asks the server for a Teams or Meet link with the change. */
  readonly addVideoCall?: boolean | undefined;
  /** Whether the attendees are told of the change, where the server lets Orbit choose; `undefined` tells them. */
  readonly notifyAttendees?: boolean | undefined;
}
