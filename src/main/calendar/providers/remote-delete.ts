import type { EditScope } from '@shared/calendar/models/edit-scope';

/**
 * An event for a provider to delete.
 */
export interface RemoteDelete {
  readonly remoteId: string;
  readonly etag?: string | undefined;
  readonly seriesRemoteId?: string | undefined;
  readonly scope: EditScope;
  /** Whether the attendees are told it is cancelled, where the server lets Orbit choose; `undefined` tells them. */
  readonly notifyAttendees?: boolean | undefined;
}
