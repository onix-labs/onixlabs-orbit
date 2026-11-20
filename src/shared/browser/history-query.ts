/**
 * A search of the history, newest first.
 */
export interface HistoryQuery {
  /** Words to find in the address or title; empty for everything. */
  readonly text: string;
  readonly limit: number;
  /** Only visits before this time, for the next page of results. */
  readonly before?: number | undefined;
}
