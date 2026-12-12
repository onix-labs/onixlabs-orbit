import { isoDateToUtc } from './iso-date-to-utc';

const dayLength: number = 24 * 60 * 60 * 1000;

/**
 * Counts the whole days from one day to another.
 * @param from The first day, as `YYYY-MM-DD`.
 * @param to The second day, as `YYYY-MM-DD`.
 * @returns Returns the days; negative when `to` comes first.
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((isoDateToUtc(to).getTime() - isoDateToUtc(from).getTime()) / dayLength);
}
