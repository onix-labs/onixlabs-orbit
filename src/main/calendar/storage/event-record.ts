import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

import type { SyncState } from './sync-state';

/**
 * An event as the main process keeps it: the event, and how it maps to the server's copy.
 */
export interface EventRecord {
  readonly event: CalendarEvent;
  /** Graph's event id, or the CalDAV object's URL. */
  readonly remoteId?: string | undefined;
  /** The server's version, sent back with changes so a newer copy is never overwritten. */
  readonly etag?: string | undefined;
  /** For one occurrence of a Graph series: the series' id. */
  readonly seriesRemoteId?: string | undefined;
  /** The CalDAV object as fetched, so writing it back keeps what Orbit does not model. */
  readonly rawIcs?: string | undefined;
  readonly syncState: SyncState;
}
