/**
 * The span of time a sync keeps in Orbit's cache, in milliseconds since the epoch.
 */
export interface SyncWindow {
  readonly start: number;
  readonly end: number;
}
