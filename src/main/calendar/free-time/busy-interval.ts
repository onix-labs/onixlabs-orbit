/**
 * A span of time someone is busy, in milliseconds since the epoch.
 */
export interface BusyInterval {
  readonly start: number;
  readonly end: number;
}
