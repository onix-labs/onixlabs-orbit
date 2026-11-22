/**
 * What Orbit keeps between syncs of one Microsoft calendar, in the calendar's `syncToken` column:
 * Graph's delta link, and when the window was last fetched whole.
 */
export interface GraphDeltaState {
  /** When the last full fetch of the window ran, in milliseconds since the epoch. */
  readonly fullSyncAt: number;
  /** Graph's `@odata.deltaLink`, which answers only what changed since. */
  readonly link: string;
}
