import { addDays } from './add-days';
import { addMonths } from './add-months';
import type { Weekday } from './weekday';
import { weekdayOf } from './weekday-of';

/**
 * Finds a weekday at its place in a month: the first Monday, the last Friday.
 * @param month Any day of the month, as `YYYY-MM-DD`.
 * @param weekday The weekday.
 * @param place 1 to 4, or -1 for the last.
 * @returns Returns the day.
 */
export function nthWeekdayOfMonth(month: string, weekday: Weekday, place: number): string {
  const first: string = `${month.slice(0, 8)}01`;
  if (place < 0) {
    let day: string = addDays(addMonths(first, 1), -1);
    while (weekdayOf(day) !== weekday) {
      day = addDays(day, -1);
    }
    return day;
  }
  let day: string = first;
  while (weekdayOf(day) !== weekday) {
    day = addDays(day, 1);
  }
  return addDays(day, 7 * (Math.max(1, Math.min(4, place)) - 1));
}
