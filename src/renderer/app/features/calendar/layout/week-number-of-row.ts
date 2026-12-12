import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { isoWeekNumber } from '@shared/calendar/time/iso-week-number';
import { weekdayIndex } from '@shared/calendar/time/weekday-index';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import { Weekday } from '@shared/calendar/time/weekday';

/**
 * The week number beside a row of seven days. It is the ISO week of the row's Thursday, so a row
 * starting on Monday has its exact ISO number, and a row starting on Sunday or Saturday takes the
 * number most of its days share.
 * @param first The row's first day.
 * @returns Returns 1 to 53.
 */
export function weekNumberOfRow(first: CivilDate): number {
  const ahead: number = (weekdayIndex(Weekday.Thursday) - weekdayIndex(weekdayOf(first)) + 7) % 7;
  return isoWeekNumber(addDays(first, ahead));
}
