import type { CivilDate } from './civil-date';
import { daysInMonth } from './days-in-month';

/**
 * Which occurrence of its weekday a date is in its month: 1 to 4, or -1 for the last.
 * @param date The date.
 * @returns Returns the ordinal.
 */
export function weekdayOrdinal(date: CivilDate): number {
  return date.day + 7 > daysInMonth(date.year, date.month) ? -1 : Math.ceil(date.day / 7);
}
