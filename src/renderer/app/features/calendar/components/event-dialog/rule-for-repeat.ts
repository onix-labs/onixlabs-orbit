import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { daysInMonth } from '@shared/calendar/time/days-in-month';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import { RepeatChoice } from './repeat-choice';
import type { RepeatEnd } from './repeat-end';
import { RepeatEndChoice } from './repeat-end-choice';

const weekdays: ReadonlyArray<RecurrenceDay> = [
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
].map((weekday: Weekday): RecurrenceDay => ({ weekday }));

/**
 * Which occurrence of its weekday a date is in its month: 1 to 4, or -1 for the last.
 * @param date The date.
 * @returns Returns the ordinal.
 */
export function weekdayOrdinal(date: CivilDate): number {
  return date.day + 7 > daysInMonth(date.year, date.month) ? -1 : Math.ceil(date.day / 7);
}

/**
 * The rule a repeat choice stands for, starting on a date.
 * @param choice The choice.
 * @param start The first date.
 * @param end When it stops.
 * @param isAllDay Whether the event is all-day (UNTIL is then a date).
 * @param timeZone The event's zone (UNTIL is then the end of that day there).
 * @param weekStart The day weeks start on.
 * @param custom The rule to keep for {@link RepeatChoice.Custom}, or the builder's for
 * {@link RepeatChoice.Builder}.
 * @returns Returns the rule, or `undefined` for no repeat.
 */
export function ruleForRepeat(
  choice: RepeatChoice,
  start: CivilDate,
  end: RepeatEnd,
  isAllDay: boolean,
  timeZone: string,
  weekStart: Weekday,
  custom?: RecurrenceRule,
): RecurrenceRule | undefined {
  const base: RecurrenceRule = {
    frequency: RecurrenceFrequency.Daily,
    interval: 1,
    byDay: [],
    byMonthDay: [],
    byMonth: [],
    bySetPosition: [],
    weekStart,
  };
  let rule: RecurrenceRule;
  switch (choice) {
    case RepeatChoice.None:
      return undefined;
    case RepeatChoice.Custom:
    case RepeatChoice.Builder:
      if (custom === undefined) {
        return undefined;
      }
      // A rule only another app can describe is kept whole, its end included.
      if (custom.original !== undefined) {
        return custom;
      }
      rule = custom;
      break;
    case RepeatChoice.Daily:
      rule = base;
      break;
    case RepeatChoice.Weekdays:
      rule = { ...base, frequency: RecurrenceFrequency.Weekly, byDay: weekdays };
      break;
    case RepeatChoice.Weekly:
      rule = { ...base, frequency: RecurrenceFrequency.Weekly, byDay: [{ weekday: weekdayOf(start) }] };
      break;
    case RepeatChoice.Fortnightly:
      rule = { ...base, frequency: RecurrenceFrequency.Weekly, interval: 2, byDay: [{ weekday: weekdayOf(start) }] };
      break;
    case RepeatChoice.Monthly:
      rule = { ...base, frequency: RecurrenceFrequency.Monthly, byMonthDay: [start.day] };
      break;
    case RepeatChoice.MonthlyWeekday:
      rule = {
        ...base,
        frequency: RecurrenceFrequency.Monthly,
        byDay: [{ weekday: weekdayOf(start), ordinal: weekdayOrdinal(start) }],
      };
      break;
    case RepeatChoice.Yearly:
      rule = { ...base, frequency: RecurrenceFrequency.Yearly };
      break;
  }
  const until: CivilDate | undefined = parseCivilDate(end.until);
  return {
    ...rule,
    count: end.choice === RepeatEndChoice.After ? Math.max(1, Math.round(end.count)) : undefined,
    until:
      end.choice === RepeatEndChoice.OnDate && until !== undefined
        ? isAllDay
          ? end.until
          : new Date(instantFromZoned({ ...until, hour: 23, minute: 59, second: 59 }, timeZone)).toISOString()
        : undefined,
  };
}
