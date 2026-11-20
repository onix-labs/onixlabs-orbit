import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import type { MonthCell } from './month-cell';
import { occurrencesOnDay } from './occurrences-on-day';

/**
 * The month grid: the view's days in rows of seven, each with its occurrences.
 * @param days The view's days (a multiple of seven).
 * @param month The month being shown.
 * @param today Today, in the user's zone.
 * @param occurrences The occurrences in the range.
 * @param timeZone The user's zone.
 * @returns Returns the weeks.
 */
export function monthWeeks(
  days: ReadonlyArray<CivilDate>,
  month: CivilDate,
  today: CivilDate,
  occurrences: ReadonlyArray<CalendarOccurrence>,
  timeZone: string,
): ReadonlyArray<ReadonlyArray<MonthCell>> {
  const weeks: Array<ReadonlyArray<MonthCell>> = [];
  for (let index: number = 0; index < days.length; index += 7) {
    weeks.push(
      days.slice(index, index + 7).map((date: CivilDate): MonthCell => ({
        key: formatCivilDate(date),
        date,
        isInMonth: date.month === month.month && date.year === month.year,
        isToday: compareCivilDates(date, today) === 0,
        occurrences: occurrencesOnDay(occurrences, date, timeZone),
      })),
    );
  }
  return weeks;
}
