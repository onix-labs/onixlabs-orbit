import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import { RepeatChoice } from './repeat-choice';
import type { RepeatEnd } from '../../../../shared/ui/repeat-builder/repeat-end';
import { RepeatEndChoice } from '../../../../shared/ui/repeat-builder/repeat-end-choice';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';

const working: ReadonlyArray<Weekday> = [
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
];

function only(rule: RecurrenceRule, ...parts: ReadonlyArray<'byDay' | 'byMonthDay'>): boolean {
  return (
    rule.byMonth.length === 0 &&
    rule.bySetPosition.length === 0 &&
    (parts.includes('byDay') || rule.byDay.length === 0) &&
    (parts.includes('byMonthDay') || rule.byMonthDay.length === 0)
  );
}

/**
 * Which of the dialog's repeat choices a rule is, so editing an event shows its repeat.
 * @param rule The rule, or `undefined` for none.
 * @param start The series' first date.
 * @returns Returns the choice; {@link RepeatChoice.Custom} when none fits.
 */
export function repeatOfRule(rule: RecurrenceRule | undefined, start: CivilDate): RepeatChoice {
  if (rule === undefined) {
    return RepeatChoice.None;
  }
  const days: ReadonlyArray<Weekday> = rule.byDay.map((day: RecurrenceDay): Weekday => day.weekday);
  const isStartDay: boolean = days.length === 0 || (days.length === 1 && days[0] === weekdayOf(start));
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily:
      return rule.interval === 1 && only(rule) ? RepeatChoice.Daily : RepeatChoice.Custom;
    case RecurrenceFrequency.Weekly:
      if (
        rule.interval === 1 &&
        only(rule, 'byDay') &&
        days.length === 5 &&
        working.every((day: Weekday): boolean => days.includes(day))
      ) {
        return RepeatChoice.Weekdays;
      }
      if (only(rule, 'byDay') && isStartDay) {
        return rule.interval === 1
          ? RepeatChoice.Weekly
          : rule.interval === 2
            ? RepeatChoice.Fortnightly
            : RepeatChoice.Custom;
      }
      return RepeatChoice.Custom;
    case RecurrenceFrequency.Monthly: {
      if (rule.interval !== 1) {
        return RepeatChoice.Custom;
      }
      const day: RecurrenceDay | undefined = rule.byDay[0];
      if (
        only(rule, 'byDay') &&
        rule.byDay.length === 1 &&
        day?.weekday === weekdayOf(start) &&
        day.ordinal === weekdayOrdinal(start)
      ) {
        return RepeatChoice.MonthlyWeekday;
      }
      const sameDay: boolean =
        rule.byMonthDay.length === 0 || (rule.byMonthDay.length === 1 && rule.byMonthDay[0] === start.day);
      return only(rule, 'byMonthDay') && sameDay ? RepeatChoice.Monthly : RepeatChoice.Custom;
    }
    case RecurrenceFrequency.Yearly:
      return rule.interval === 1 && only(rule) ? RepeatChoice.Yearly : RepeatChoice.Custom;
  }
}

/**
 * When a rule stops, as the dialog's fields hold it.
 * @param rule The rule.
 * @param timeZone The event's zone, to turn an UNTIL instant into a date.
 * @param fallbackUntil The date to offer if the user picks "on a date".
 * @returns Returns the end.
 */
export function repeatEndOfRule(rule: RecurrenceRule | undefined, timeZone: string, fallbackUntil: string): RepeatEnd {
  if (rule?.count !== undefined) {
    return { choice: RepeatEndChoice.After, count: rule.count, until: fallbackUntil };
  }
  if (rule?.until !== undefined) {
    const instant: number | undefined = parseInstant(rule.until);
    const date: CivilDate | undefined =
      instant === undefined ? parseCivilDate(rule.until) : civilDateOf(instant, timeZone);
    return {
      choice: RepeatEndChoice.OnDate,
      count: 10,
      until: date === undefined ? fallbackUntil : formatCivilDate(date),
    };
  }
  return { choice: RepeatEndChoice.Never, count: 10, until: fallbackUntil };
}
