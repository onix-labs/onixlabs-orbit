/**
 * A series a provider expands, to end just before one of its occurrences ("this and following").
 */
export interface RemoteSeriesEnd {
  readonly seriesRemoteId: string;
  /** The first occurrence the series no longer has: an ISO instant, or a date for all-day ones. */
  readonly before: string;
}
