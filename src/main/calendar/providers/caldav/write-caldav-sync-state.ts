import type { CalDavSyncState } from './caldav-sync-state';

/**
 * Writes a CalDAV calendar's sync state for its `syncToken` column.
 * @param state The state.
 * @returns Returns the text, or `undefined` when there is nothing to keep.
 */
export function writeCalDavSyncState(state: CalDavSyncState): string | undefined {
  if (state.ctag === undefined && state.token === undefined) {
    return undefined;
  }
  return `cd1:${state.ctag ?? ''}\u0001${state.token ?? ''}`;
}
