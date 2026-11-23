/**
 * A Graph `recurrencePattern`: `daily`, `weekly`, `absoluteMonthly`, `relativeMonthly`,
 * `absoluteYearly` or `relativeYearly`.
 */
export interface GraphRecurrencePatternDto {
  readonly type: string;
  readonly interval?: number | null | undefined;
  readonly daysOfWeek?: ReadonlyArray<string> | null | undefined;
  readonly dayOfMonth?: number | null | undefined;
  readonly month?: number | null | undefined;
  /** `first` to `fourth`, or `last`. */
  readonly index?: string | null | undefined;
  readonly firstDayOfWeek?: string | null | undefined;
}
