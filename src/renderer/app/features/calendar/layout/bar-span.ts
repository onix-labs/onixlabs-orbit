import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * Which of a row of days an occurrence drawn as a bar covers.
 */
export interface BarSpan {
  readonly occurrence: CalendarOccurrence;
  /** The first of the row's days it covers, from 0. */
  readonly first: number;
  /** How many of the row's days it covers. */
  readonly span: number;
  /** It began before the row's first day. */
  readonly continuesBefore: boolean;
  /** It goes on after the row's last day. */
  readonly continuesAfter: boolean;
}
