import type { CivilDate } from './civil-date';

const millisecondsPerDay: number = 86_400_000;

/**
 * The number of days from 1 January 1970 to a date, so dates can be compared and counted with
 * plain arithmetic.
 * @param date The date.
 * @returns Returns the day number (negative before 1970).
 */
export function dayNumber(date: CivilDate): number {
  return Math.round(Date.UTC(date.year, date.month - 1, date.day) / millisecondsPerDay);
}
