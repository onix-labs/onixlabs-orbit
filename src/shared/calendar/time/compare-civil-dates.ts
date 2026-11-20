import type { CivilDate } from './civil-date';
import { dayNumber } from './day-number';

/**
 * Orders two dates.
 * @param left The first date.
 * @param right The second date.
 * @returns Returns a negative number when `left` is earlier, 0 when they are the same day, and a
 * positive number when it is later.
 */
export function compareCivilDates(left: CivilDate, right: CivilDate): number {
  return dayNumber(left) - dayNumber(right);
}
