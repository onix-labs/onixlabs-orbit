import { isoDateToUtc } from './iso-date-to-utc';
import { utcToIsoDate } from './utc-to-iso-date';

/**
 * Moves a day forward by whole months, keeping the day of the month where it exists and taking the
 * month's last day where it does not (31 January plus a month is 28 or 29 February).
 * @param date The day, as `YYYY-MM-DD`.
 * @param months How many months.
 * @returns Returns the new day.
 */
export function addMonths(date: string, months: number): string {
  const start: Date = isoDateToUtc(date);
  const day: number = start.getUTCDate();
  const target: Date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
  const lastDay: number = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return utcToIsoDate(target);
}
