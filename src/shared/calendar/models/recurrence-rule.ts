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
  /** For a yearly rule: which weeks of the year (BYWEEKNO; `-1` for the last). */
  readonly byWeekNumber?: ReadonlyArray<number> | undefined;
  /** For a yearly rule: which days of the year (BYYEARDAY; `-1` for 31 December). */
  readonly byYearDay?: ReadonlyArray<number> | undefined;
  /**
   * The RRULE as written, kept only when it has parts Orbit can't follow (say BYHOUR), so its
   * dates may be shown wrongly. It is written back unchanged unless the user changes the repeat.
   */
  readonly original?: string | undefined;
}
