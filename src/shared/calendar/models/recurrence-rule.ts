import type { Weekday } from '../time/weekday';
import type { RecurrenceDay } from './recurrence-day';
import type { RecurrenceFrequency } from './recurrence-frequency';

/**
 * When a repeating event repeats: the common part of an iCalendar RRULE.
 */
export interface RecurrenceRule {
  readonly frequency: RecurrenceFrequency;
  readonly interval: number;
  /** Stops after this many occurrences, the first included. */
  readonly count?: number | undefined;
  /** Stops after this time (inclusive): an ISO instant for timed events, `YYYY-MM-DD` for all-day ones. */
  readonly until?: string | undefined;
  readonly byDay: ReadonlyArray<RecurrenceDay>;
  readonly byMonthDay: ReadonlyArray<number>;
  readonly byMonth: ReadonlyArray<number>;
  readonly bySetPosition: ReadonlyArray<number>;
  readonly weekStart: Weekday;
}
