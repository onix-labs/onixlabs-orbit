import type { CivilDate } from './civil-date';
import { civilDateFromDayNumber } from './civil-date-from-day-number';
import { dayNumber } from './day-number';

/**
 * The ISO 8601 week a date is in: weeks start on Monday, and week 1 is the one holding the year's
 * first Thursday, so 29 December can be in week 1 and 1 January in week 53.
 * @param date The date.
 * @returns Returns 1 to 53.
 */
export function isoWeekNumber(date: CivilDate): number {
  const days: number = dayNumber(date);
  // 1 January 1970 was a Thursday, three days after a Monday.
  const sinceMonday: number = (((days + 3) % 7) + 7) % 7;
  const thursday: number = days - sinceMonday + 3;
  const year: number = civilDateFromDayNumber(thursday).year;
  return Math.floor((thursday - dayNumber({ year, month: 1, day: 1 })) / 7) + 1;
}
