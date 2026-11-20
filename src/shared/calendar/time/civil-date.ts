/**
 * A date on the wall calendar, with no time and no zone: 20 November 2026. Months run from 1 to 12.
 */
export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}
