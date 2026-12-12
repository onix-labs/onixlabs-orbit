import type { Weekday } from '../time/weekday';

/**
 * Someone's working hours, as their calendar service gives them: the days, and the hours on each,
 * in minutes after midnight on their own zone's clock.
 */
export interface WorkingHours {
  readonly days: ReadonlyArray<Weekday>;
  readonly start: number;
  readonly end: number;
  readonly timeZone: string;
}
