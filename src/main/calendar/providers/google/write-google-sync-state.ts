import type { GoogleSyncState } from './google-sync-state';

/**
 * Writes a Google calendar's sync state for its `syncToken` column.
 * @param state The state.
 * @returns Returns the text.
 */
export function writeGoogleSyncState(state: GoogleSyncState): string {
  return `g1:${String(state.fullSyncAt)}:${state.token}`;
}
