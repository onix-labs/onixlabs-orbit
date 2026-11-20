import type { CivilDate } from './civil-date';

const millisecondsPerDay: number = 86_400_000;

/**
 * The date a day number names (see `dayNumber`).
 * @param days Days since 1 January 1970.
 * @returns Returns the date.
 */
export function civilDateFromDayNumber(days: number): CivilDate {
  const date: Date = new Date(days * millisecondsPerDay);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}
