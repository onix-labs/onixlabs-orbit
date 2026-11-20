/**
 * What Orbit keeps between syncs of one Google calendar, in the calendar's `syncToken` column:
 * Google's sync token, and when the window was last fetched whole.
 */
export interface GoogleSyncState {
  /** When the last full fetch of the window ran, in milliseconds since the epoch. */
  readonly fullSyncAt: number;
  /** Google's `nextSyncToken` from that fetch or a later incremental one. */
  readonly token: string;
}
