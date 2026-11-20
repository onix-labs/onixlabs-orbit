import type { RemoteEvent } from './remote-event';

/**
 * What a provider fetched for one calendar.
 */
export interface RemoteFetchResult {
  /** True when the calendar has not changed since the last sync, and nothing was fetched. */
  readonly isUnchanged: boolean;
  readonly events: ReadonlyArray<RemoteEvent>;
  readonly syncToken?: string | undefined;
}
