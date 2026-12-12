import type { Weekday } from '@shared/calendar/time/weekday';

/**
 * One weekday the Custom… builder offers for a weekly repeat.
 */
export interface WeekdayToggle {
  readonly weekday: Weekday;
  /** A letter or two on the button. */
  readonly short: string;
  /** The day's name, for screen readers. */
  readonly label: string;
}
