/**
 * Graph's `recurrenceRange`, as far as Orbit reads it.
 */
export interface GraphRecurrenceRange {
  readonly type: string;
  /** For an `endDate` range: the last day, as `YYYY-MM-DD`. */
  readonly endDate?: string | undefined;
}
