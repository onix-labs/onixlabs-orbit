import { isoDateToUtc } from './iso-date-to-utc';
import { utcToIsoDate } from './utc-to-iso-date';

/**
 * Moves a day forward (or back) by whole days.
 * @param date The day, as `YYYY-MM-DD`.
 * @param days How many days; negative goes back.
 * @returns Returns the new day.
 */
export function addDays(date: string, days: number): string {
  const start: Date = isoDateToUtc(date);
  start.setUTCDate(start.getUTCDate() + days);
  return utcToIsoDate(start);
}
