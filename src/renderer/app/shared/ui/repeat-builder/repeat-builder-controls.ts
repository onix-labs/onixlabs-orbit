import type { FormControl } from '@angular/forms';

/**
 * The repeat builder's fields.
 */
export interface RepeatBuilderControls {
  /** Every this many… */
  readonly interval: FormControl<string>;
  /** …days, weeks, months or years (a `RecurrenceFrequency`). */
  readonly frequency: FormControl<string>;
  /** For months and years: on the day of the month or the weekday of it (a `MonthlyRepeat`). */
  readonly monthly: FormControl<string>;
  /** A `RepeatEndChoice`. */
  readonly end: FormControl<string>;
  readonly count: FormControl<string>;
  /** `YYYY-MM-DD`. */
  readonly until: FormControl<string>;
}
