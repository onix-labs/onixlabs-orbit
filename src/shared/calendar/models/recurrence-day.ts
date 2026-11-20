import type { Weekday } from '../time/weekday';

/**
 * One BYDAY entry: a weekday, and for monthly and yearly rules optionally which one (`2` for the
 * second, `-1` for the last).
 */
export interface RecurrenceDay {
  readonly weekday: Weekday;
  readonly ordinal?: number | undefined;
}
