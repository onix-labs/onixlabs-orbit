/**
 * Graph's `recurrencePattern`, as far as Orbit reads it.
 */
export interface GraphRecurrencePattern {
  readonly type: string;
  readonly interval: number;
  readonly daysOfWeek?: ReadonlyArray<string> | undefined;
  /** For relative monthly and yearly patterns: `first` to `fourth`, or `last`. */
  readonly index?: string | undefined;
}
