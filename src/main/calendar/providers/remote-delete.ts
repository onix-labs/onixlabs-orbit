import type { EditScope } from '@shared/calendar/models/edit-scope';

/**
 * An event for a provider to delete.
 */
export interface RemoteDelete {
  readonly remoteId: string;
  readonly etag?: string | undefined;
  readonly seriesRemoteId?: string | undefined;
  readonly scope: EditScope;
}
