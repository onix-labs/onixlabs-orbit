import { addDays } from './add-days';
import type { CivilDate } from './civil-date';
import type { Weekday } from './weekday';
import { weekdayIndex } from './weekday-index';
import { weekdayOf } from './weekday-of';

/**
 * The first day of the week a date is in.
 * @param date The date.
 * @param weekStart The day weeks start on.
 * @returns Returns the date of the week's first day.
 */
export function startOfWeek(date: CivilDate, weekStart: Weekday): CivilDate {
  const back: number = (weekdayIndex(weekdayOf(date)) - weekdayIndex(weekStart) + 7) % 7;
  return addDays(date, -back);
}
