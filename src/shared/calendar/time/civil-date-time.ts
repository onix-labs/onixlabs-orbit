import type { CivilDate } from './civil-date';

/**
 * A date and a time on the wall clock, with no zone: 20 November 2026 at 09:30. It only becomes an
 * instant once a time zone says whose wall the clock is on.
 */
export interface CivilDateTime extends CivilDate {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}
