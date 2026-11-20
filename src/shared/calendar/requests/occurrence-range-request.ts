/**
 * Asks for the occurrences in a span of time (ISO instants; the end is exclusive).
 */
export interface OccurrenceRangeRequest {
  readonly start: string;
  readonly end: string;
}
