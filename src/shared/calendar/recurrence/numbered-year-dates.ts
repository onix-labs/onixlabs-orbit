import { addDays } from '../time/add-days';
import type { CivilDate } from '../time/civil-date';
import { civilDateFromDayNumber } from '../time/civil-date-from-day-number';
import { dayNumber } from '../time/day-number';
import { daysInMonth } from '../time/days-in-month';
import { startOfWeek } from '../time/start-of-week';
import type { Weekday } from '../time/weekday';
import { weekdayOf } from '../time/weekday-of';
import type { RecurrenceDay } from '../models/recurrence-day';
import type { RecurrenceRule } from '../models/recurrence-rule';

function weeksIn(year: number, weekStart: Weekday): number {
  const first: number = dayNumber(startOfWeek({ year, month: 1, day: 4 }, weekStart));
  const next: number = dayNumber(startOfWeek({ year: year + 1, month: 1, day: 4 }, weekStart));
  return (next - first) / 7;
}

/** The days of the numbered weeks (RFC 5545: week 1 is the first with four days in the year). */
function weekDays(year: number, weeks: ReadonlyArray<number>, weekStart: Weekday): ReadonlyArray<CivilDate> {
  const firstWeek: CivilDate = startOfWeek({ year, month: 1, day: 4 }, weekStart);
  const count: number = weeksIn(year, weekStart);
  return weeks.flatMap((week: number): ReadonlyArray<CivilDate> => {
    const number: number = week > 0 ? week : count + week + 1;
    if (number < 1 || number > count) {
      return [];
    }
    const start: CivilDate = addDays(firstWeek, (number - 1) * 7);
    return Array.from({ length: 7 }, (_: unknown, index: number): CivilDate => addDays(start, index));
  });
}

function yearDays(year: number, days: ReadonlyArray<number>): ReadonlyArray<CivilDate> {
  const first: number = dayNumber({ year, month: 1, day: 1 });
  const length: number = dayNumber({ year: year + 1, month: 1, day: 1 }) - first;
  return days.flatMap((day: number): ReadonlyArray<CivilDate> => {
    const index: number = day > 0 ? day - 1 : length + day;
    return index >= 0 && index < length ? [civilDateFromDayNumber(first + index)] : [];
  });
}

function matchesMonthDay(date: CivilDate, byMonthDay: ReadonlyArray<number>): boolean {
  const length: number = daysInMonth(date.year, date.month);
  return byMonthDay.some((day: number): boolean => (day > 0 ? day : length + day + 1) === date.day);
}

/**
 * The dates one year of a yearly rule with BYWEEKNO or BYYEARDAY produces, before BYSETPOS. Each
 * part narrows the days the earlier ones chose (BYMONTH, then the weeks or days of the year, then
 * BYMONTHDAY), and BYDAY keeps only its weekdays, as RFC 5545's table for YEARLY rules says. With
 * weeks but no weekdays, a week gives the series' own weekday.
 * @param rule The rule.
 * @param first The series' first date.
 * @param year The year.
 * @returns Returns the dates, unsorted and possibly repeated.
 */
export function numberedYearDates(rule: RecurrenceRule, first: CivilDate, year: number): ReadonlyArray<CivilDate> {
  const byWeekNumber: ReadonlyArray<number> = rule.byWeekNumber ?? [];
  const byYearDay: ReadonlyArray<number> = rule.byYearDay ?? [];
  let dates: ReadonlyArray<CivilDate> =
    byWeekNumber.length > 0 ? weekDays(year, byWeekNumber, rule.weekStart) : yearDays(year, byYearDay);
  if (byWeekNumber.length > 0 && byYearDay.length > 0) {
    const wanted: ReadonlySet<number> = new Set<number>(yearDays(year, byYearDay).map(dayNumber));
    dates = dates.filter((date: CivilDate): boolean => wanted.has(dayNumber(date)));
  }
  if (rule.byMonth.length > 0) {
    dates = dates.filter((date: CivilDate): boolean => rule.byMonth.includes(date.month));
  }
  if (rule.byMonthDay.length > 0) {
    dates = dates.filter((date: CivilDate): boolean => matchesMonthDay(date, rule.byMonthDay));
  }
  const weekdays: ReadonlyArray<Weekday> =
    rule.byDay.length > 0
      ? rule.byDay.map((entry: RecurrenceDay): Weekday => entry.weekday)
      : byWeekNumber.length > 0 && byYearDay.length === 0 && rule.byMonthDay.length === 0
        ? [weekdayOf(first)]
        : [];
  return weekdays.length === 0 ? dates : dates.filter((date: CivilDate): boolean => weekdays.includes(weekdayOf(date)));
}
