import type { CivilDateTime } from '../time/civil-date-time';
import type { RecurrenceRule } from '../models/recurrence-rule';

/**
 * What {@link expandRecurrence} needs to know about a series.
 */
export interface RecurrenceExpansion {
  readonly rule: RecurrenceRule;
  /** DTSTART on the wall clock of the event's zone (midnight for all-day events). */
  readonly firstStart: CivilDateTime;
  readonly isAllDay: boolean;
  readonly timeZone: string;
  /** Original starts removed from the series (EXDATE), as event times. */
  readonly exceptionDates: ReadonlyArray<string>;
  /** Extra starts added to the series (RDATE), as event times; COUNT doesn't count them. */
  readonly recurrenceDates?: ReadonlyArray<string> | undefined;
  /** Only occurrences starting before this instant are produced. */
  readonly windowEnd: number;
  /** Occurrences ending before this instant are skipped (but still counted for COUNT). */
  readonly windowStart: number;
  /** How long each occurrence lasts: milliseconds for timed events, days for all-day ones. */
  readonly length: number;
  /** The zone that decides when an all-day occurrence's day begins and ends. */
  readonly viewTimeZone: string;
}
