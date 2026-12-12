import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';
import { weekdayIndex } from '@shared/calendar/time/weekday-index';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import type { CustomRepeat } from '../../../../shared/ui/repeat-builder/custom-repeat';
import { MonthlyRepeat } from '../../../../shared/ui/repeat-builder/monthly-repeat';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';

/**
 * The rule the builder's fields stand for, without its end (the dialog's end fields add that).
 * Weekdays are written in the week's order, starting from the day weeks start on.
 * @param custom The fields.
 * @param start The series' first date.
 * @param weekStart The day weeks start on.
 * @returns Returns the rule.
 */
export function ruleForCustomRepeat(custom: CustomRepeat, start: CivilDate, weekStart: Weekday): RecurrenceRule {
  const base: RecurrenceRule = {
    frequency: custom.frequency,
    interval: Math.min(999, Math.max(1, Math.round(custom.interval))),
    byDay: [],
    byMonthDay: [],
    byMonth: [],
    bySetPosition: [],
    weekStart,
  };
  const ownWeekday: RecurrenceDay = { weekday: weekdayOf(start), ordinal: weekdayOrdinal(start) };
  switch (custom.frequency) {
    case RecurrenceFrequency.Daily:
      return base;
    case RecurrenceFrequency.Weekly: {
      const order: (weekday: Weekday) => number = (weekday: Weekday): number =>
        (weekdayIndex(weekday) - weekdayIndex(weekStart) + 7) % 7;
      const days: ReadonlyArray<Weekday> = custom.weekdays.length === 0 ? [weekdayOf(start)] : custom.weekdays;
      return {
        ...base,
        byDay: [...new Set<Weekday>(days)]
          .sort((left: Weekday, right: Weekday): number => order(left) - order(right))
          .map((weekday: Weekday): RecurrenceDay => ({ weekday })),
      };
    }
    case RecurrenceFrequency.Monthly:
      return custom.monthly === MonthlyRepeat.WeekdayOfMonth
        ? { ...base, byDay: [ownWeekday] }
        : { ...base, byMonthDay: [start.day] };
    case RecurrenceFrequency.Yearly:
      return custom.monthly === MonthlyRepeat.WeekdayOfMonth
        ? { ...base, byMonth: [start.month], byDay: [ownWeekday] }
        : base;
  }
}
