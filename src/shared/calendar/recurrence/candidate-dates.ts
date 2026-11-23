import { addDays } from '../time/add-days';
import type { CivilDate } from '../time/civil-date';
import { compareCivilDates } from '../time/compare-civil-dates';
import { daysInMonth } from '../time/days-in-month';
import { startOfWeek } from '../time/start-of-week';
import type { Weekday } from '../time/weekday';
import { weekdayIndex } from '../time/weekday-index';
import { weekdayOf } from '../time/weekday-of';
import type { RecurrenceDay } from '../models/recurrence-day';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import type { RecurrenceRule } from '../models/recurrence-rule';
import { numberedYearDates } from './numbered-year-dates';

function weekdaysIn(year: number, month: number, weekday: Weekday): ReadonlyArray<CivilDate> {
  const first: CivilDate = { year, month, day: 1 };
  const offset: number = (weekdayIndex(weekday) - weekdayIndex(weekdayOf(first)) + 7) % 7;
  const result: Array<CivilDate> = [];
  for (let day: number = 1 + offset; day <= daysInMonth(year, month); day += 7) {
    result.push({ year, month, day });
  }
  return result;
}

function pick<TItem>(items: ReadonlyArray<TItem>, ordinal: number | undefined): ReadonlyArray<TItem> {
  if (ordinal === undefined) {
    return items;
  }
  const item: TItem | undefined = ordinal > 0 ? items[ordinal - 1] : items[items.length + ordinal];
  return item === undefined ? [] : [item];
}

function monthDays(year: number, month: number, byMonthDay: ReadonlyArray<number>): ReadonlyArray<CivilDate> {
  const length: number = daysInMonth(year, month);
  return byMonthDay
    .map((day: number): number => (day > 0 ? day : length + day + 1))
    .filter((day: number): boolean => day >= 1 && day <= length)
    .map((day: number): CivilDate => ({ year, month, day }));
}

function byDayInMonth(year: number, month: number, byDay: ReadonlyArray<RecurrenceDay>): ReadonlyArray<CivilDate> {
  return byDay.flatMap((entry: RecurrenceDay): ReadonlyArray<CivilDate> =>
    pick(weekdaysIn(year, month, entry.weekday), entry.ordinal),
  );
}

function byDayInYear(year: number, byDay: ReadonlyArray<RecurrenceDay>): ReadonlyArray<CivilDate> {
  return byDay.flatMap((entry: RecurrenceDay): ReadonlyArray<CivilDate> => {
    const all: Array<CivilDate> = [];
    for (let month: number = 1; month <= 12; month++) {
      all.push(...weekdaysIn(year, month, entry.weekday));
    }
    return pick(all, entry.ordinal);
  });
}

function matchesWeekday(date: CivilDate, byDay: ReadonlyArray<RecurrenceDay>): boolean {
  return byDay.length === 0 || byDay.some((entry: RecurrenceDay): boolean => entry.weekday === weekdayOf(date));
}

function sortedUnique(dates: ReadonlyArray<CivilDate>): Array<CivilDate> {
  const seen: Set<string> = new Set<string>();
  return [...dates].sort(compareCivilDates).filter((date: CivilDate): boolean => {
    const key: string = `${String(date.year)}-${String(date.month)}-${String(date.day)}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function applySetPosition(dates: Array<CivilDate>, positions: ReadonlyArray<number>): ReadonlyArray<CivilDate> {
  if (positions.length === 0) {
    return dates;
  }
  return sortedUnique(positions.flatMap((position: number): ReadonlyArray<CivilDate> => pick(dates, position)));
}

/**
 * The dates one period of a rule produces, in order: period `index` is the `index`-th day, week,
 * month or year (counting by the rule's interval) from the series' first date.
 * @param rule The rule.
 * @param first The series' first date (DTSTART's date).
 * @param index Which period.
 * @returns Returns the dates, which may be before `first` in the first period.
 */
export function candidateDates(rule: RecurrenceRule, first: CivilDate, index: number): ReadonlyArray<CivilDate> {
  const step: number = index * rule.interval;
  const inMonths: (date: CivilDate) => boolean = (date: CivilDate): boolean =>
    rule.byMonth.length === 0 || rule.byMonth.includes(date.month);
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily: {
      const date: CivilDate = addDays(first, step);
      const inMonthDays: boolean =
        rule.byMonthDay.length === 0 ||
        monthDays(date.year, date.month, rule.byMonthDay).some((day: CivilDate): boolean => day.day === date.day);
      return inMonths(date) && inMonthDays && matchesWeekday(date, rule.byDay) ? [date] : [];
    }
    case RecurrenceFrequency.Weekly: {
      const weekStart: CivilDate = addDays(startOfWeek(first, rule.weekStart), step * 7);
      const wanted: ReadonlyArray<Weekday> =
        rule.byDay.length === 0 ? [weekdayOf(first)] : rule.byDay.map((entry: RecurrenceDay): Weekday => entry.weekday);
      const dates: Array<CivilDate> = sortedUnique(
        wanted.map((weekday: Weekday): CivilDate =>
          addDays(weekStart, (weekdayIndex(weekday) - weekdayIndex(rule.weekStart) + 7) % 7),
        ),
      ).filter(inMonths);
      return applySetPosition(dates, rule.bySetPosition);
    }
    case RecurrenceFrequency.Monthly: {
      const monthIndex: number = first.year * 12 + first.month - 1 + step;
      const year: number = Math.floor(monthIndex / 12);
      const month: number = monthIndex - year * 12 + 1;
      if (!inMonths({ year, month, day: 1 })) {
        return [];
      }
      let dates: Array<CivilDate>;
      if (rule.byMonthDay.length > 0) {
        dates = sortedUnique(monthDays(year, month, rule.byMonthDay)).filter((date: CivilDate): boolean =>
          matchesWeekday(date, rule.byDay),
        );
      } else if (rule.byDay.length > 0) {
        dates = sortedUnique(byDayInMonth(year, month, rule.byDay));
      } else {
        dates = first.day <= daysInMonth(year, month) ? [{ year, month, day: first.day }] : [];
      }
      return applySetPosition(dates, rule.bySetPosition);
    }
    case RecurrenceFrequency.Yearly: {
      const year: number = first.year + step;
      const months: ReadonlyArray<number> = rule.byMonth.length > 0 ? rule.byMonth : [first.month];
      let dates: Array<CivilDate>;
      if ((rule.byWeekNumber ?? []).length > 0 || (rule.byYearDay ?? []).length > 0) {
        dates = sortedUnique(numberedYearDates(rule, first, year));
      } else if (rule.byMonthDay.length > 0) {
        dates = sortedUnique(
          months.flatMap((month: number): ReadonlyArray<CivilDate> => monthDays(year, month, rule.byMonthDay)),
        ).filter((date: CivilDate): boolean => matchesWeekday(date, rule.byDay));
      } else if (rule.byDay.length > 0) {
        dates = sortedUnique(
          rule.byMonth.length > 0
            ? months.flatMap((month: number): ReadonlyArray<CivilDate> => byDayInMonth(year, month, rule.byDay))
            : byDayInYear(year, rule.byDay),
        );
      } else {
        // BYMONTH may list its months in any order; the dates go in the year's.
        dates = sortedUnique(
          months
            .filter((month: number): boolean => first.day <= daysInMonth(year, month))
            .map((month: number): CivilDate => ({ year, month, day: first.day })),
        );
      }
      return applySetPosition(dates, rule.bySetPosition);
    }
  }
}
