import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import type { CustomRepeat } from '../../../../shared/ui/repeat-builder/custom-repeat';
import { MonthlyRepeat } from '../../../../shared/ui/repeat-builder/monthly-repeat';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';

/**
 * The builder's fields for a rule, when the builder can say what the rule says: every N days,
 * weeks on some weekdays, or months and years on the series' own day or weekday of the month.
 * @param rule The rule.
 * @param start The series' first date.
 * @returns Returns the fields, or `undefined` for a rule only another app can describe.
 */
export function customRepeatOfRule(rule: RecurrenceRule, start: CivilDate): CustomRepeat | undefined {
  const hasNoOtherParts: boolean =
    rule.original === undefined &&
    rule.bySetPosition.length === 0 &&
    (rule.byWeekNumber ?? []).length === 0 &&
    (rule.byYearDay ?? []).length === 0;
  if (!hasNoOtherParts) {
    return undefined;
  }
  const base: CustomRepeat = {
    frequency: rule.frequency,
    interval: rule.interval,
    weekdays: [weekdayOf(start)],
    monthly: MonthlyRepeat.DayOfMonth,
  };
  const ordinal: RecurrenceDay | undefined = rule.byDay[0];
  const isOwnWeekdayOfMonth: boolean =
    rule.byDay.length === 1 &&
    ordinal?.weekday === weekdayOf(start) &&
    (ordinal.ordinal === weekdayOrdinal(start) || ordinal.ordinal === Math.ceil(start.day / 7));
  const isOwnDayOfMonth: boolean =
    rule.byMonthDay.length === 0 || (rule.byMonthDay.length === 1 && rule.byMonthDay[0] === start.day);
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily:
      return rule.byDay.length === 0 && rule.byMonthDay.length === 0 && rule.byMonth.length === 0 ? base : undefined;
    case RecurrenceFrequency.Weekly:
      if (
        rule.byMonthDay.length > 0 ||
        rule.byMonth.length > 0 ||
        rule.byDay.some((day: RecurrenceDay): boolean => day.ordinal !== undefined)
      ) {
        return undefined;
      }
      return {
        ...base,
        weekdays:
          rule.byDay.length === 0 ? base.weekdays : rule.byDay.map((day: RecurrenceDay): Weekday => day.weekday),
      };
    case RecurrenceFrequency.Monthly:
      if (rule.byMonth.length > 0) {
        return undefined;
      }
      if (rule.byDay.length === 0) {
        return isOwnDayOfMonth ? base : undefined;
      }
      return isOwnWeekdayOfMonth && rule.byMonthDay.length === 0
        ? { ...base, monthly: MonthlyRepeat.WeekdayOfMonth }
        : undefined;
    case RecurrenceFrequency.Yearly: {
      const isOwnMonth: boolean =
        rule.byMonth.length === 0 || (rule.byMonth.length === 1 && rule.byMonth[0] === start.month);
      if (!isOwnMonth) {
        return undefined;
      }
      if (rule.byDay.length === 0) {
        return isOwnDayOfMonth ? base : undefined;
      }
      return isOwnWeekdayOfMonth && rule.byMonth.length === 1 && rule.byMonthDay.length === 0
        ? { ...base, monthly: MonthlyRepeat.WeekdayOfMonth }
        : undefined;
    }
  }
}
