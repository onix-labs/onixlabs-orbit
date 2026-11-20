import { isoDateToUtc } from './iso-date-to-utc';
import { Weekday } from './weekday';
import { weekdaysInOrder } from './weekdays-in-order';

/**
 * The weekday a day falls on.
 * @param date The day, as `YYYY-MM-DD`.
 * @returns Returns the weekday.
 */
export function weekdayOf(date: string): Weekday {
  return weekdaysInOrder[isoDateToUtc(date).getUTCDay()] ?? Weekday.Sunday;
}
