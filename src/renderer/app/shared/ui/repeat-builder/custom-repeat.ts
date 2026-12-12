import type { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { Weekday } from '@shared/calendar/time/weekday';

import type { MonthlyRepeat } from './monthly-repeat';

/**
 * A repeat as the event dialog's Custom… builder holds it: every N days, weeks, months or years;
 * on which weekdays (weeks); and for months and years, on a day of the month or on a weekday of it
 * ("the second Tuesday").
 */
export interface CustomRepeat {
  readonly frequency: RecurrenceFrequency;
  readonly interval: number;
  /** For weekly repeats: the days, at least one. */
  readonly weekdays: ReadonlyArray<Weekday>;
  readonly monthly: MonthlyRepeat;
}
