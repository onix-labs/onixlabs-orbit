import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * A timed occurrence placed in a day column: its minutes on the day's wall clock, and its column
 * among the occurrences it overlaps.
 */
export interface PositionedOccurrence {
  readonly occurrence: CalendarOccurrence;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly column: number;
  readonly columns: number;
  /** It started on an earlier day. */
  readonly continuesBefore: boolean;
  /** It ends on a later day. */
  readonly continuesAfter: boolean;
}
