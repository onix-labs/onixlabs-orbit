import type { RemoteEvent } from './remote-event';

/**
 * What a provider fetched for one calendar.
 */
export interface RemoteFetchResult {
  /** True when the calendar has not changed since the last sync, and nothing was fetched. */
  readonly isUnchanged: boolean;
  /**
   * The events: every event in the window, or with {@link isIncremental}, only those that changed
   * since the last sync.
   */
  readonly events: ReadonlyArray<RemoteEvent>;
  /** Only what changed since the last sync (Google's sync token): what isn't listed stays as it is. */
  readonly isIncremental?: boolean | undefined;
  /** With {@link isIncremental}: the events deleted (or moved out of the window) since the last sync. */
  readonly removedRemoteIds?: ReadonlyArray<string> | undefined;
  /**
   * With {@link isIncremental}: objects fetched whole (a CalDAV series with its changed
   * occurrences), so every row of each is replaced by what came.
   */
  readonly replacedRemoteIds?: ReadonlyArray<string> | undefined;
  readonly syncToken?: string | undefined;
}
