import type { CivilDate } from './civil-date';
import { dayNumber } from './day-number';
import { Weekday } from './weekday';
import { weekdaysInOrder } from './weekdays-in-order';

/**
 * The day of the week a date falls on.
 * @param date The date.
 * @returns Returns the weekday.
 */
export function weekdayOf(date: CivilDate): Weekday {
  // 1 January 1970 was a Thursday (index 4).
  const index: number = (((dayNumber(date) + 4) % 7) + 7) % 7;
  return weekdaysInOrder[index] ?? Weekday.Sunday;
}
