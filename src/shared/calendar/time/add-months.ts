import type { CivilDate } from './civil-date';
import { daysInMonth } from './days-in-month';

/**
 * Moves a date by whole months, keeping the day where the month has it and otherwise using the
 * month's last day (31 January plus one month is 28 or 29 February).
 * @param date The date.
 * @param months How many months to move (negative moves back).
 * @returns Returns the new date.
 */
export function addMonths(date: CivilDate, months: number): CivilDate {
  const index: number = date.year * 12 + (date.month - 1) + months;
  const year: number = Math.floor(index / 12);
  const month: number = index - year * 12 + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}
