import type { CivilDate } from './civil-date';
import { civilDateFromDayNumber } from './civil-date-from-day-number';
import { dayNumber } from './day-number';

/**
 * Moves a date by whole days on the calendar, whatever the clocks do.
 * @param date The date.
 * @param days How many days to move (negative moves back).
 * @returns Returns the new date.
 */
export function addDays(date: CivilDate, days: number): CivilDate {
  return civilDateFromDayNumber(dayNumber(date) + days);
}
