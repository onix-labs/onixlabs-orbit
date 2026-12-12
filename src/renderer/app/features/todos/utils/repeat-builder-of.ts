import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday as CalendarWeekday } from '@shared/calendar/time/weekday';
import { weekdaysInOrder as calendarWeekdays } from '@shared/calendar/time/weekdays-in-order';
import { addMonths } from '@shared/todos/add-months';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import type { Weekday } from '@shared/todos/weekday';
import { weekdayOf } from '@shared/todos/weekday-of';
import { weekdaysInOrder } from '@shared/todos/weekdays-in-order';

import { MonthlyRepeat } from '../../../shared/ui/repeat-builder/monthly-repeat';
import type { RepeatBuilderValue } from '../../../shared/ui/repeat-builder/repeat-builder-value';
import { RepeatEndChoice } from '../../../shared/ui/repeat-builder/repeat-end-choice';

const frequencies: Readonly<Record<RepeatFrequency, RecurrenceFrequency>> = {
  [RepeatFrequency.Daily]: RecurrenceFrequency.Daily,
  [RepeatFrequency.Weekly]: RecurrenceFrequency.Weekly,
  [RepeatFrequency.Monthly]: RecurrenceFrequency.Monthly,
  [RepeatFrequency.Yearly]: RecurrenceFrequency.Yearly,
};

/**
 * A to-do's repeat as the shared repeat builder holds it.
 * @param rule How the to-do repeats.
 * @param start The day it is due (or today), as `YYYY-MM-DD`. A weekly repeat with no weekdays
 *   falls on its weekday; an end three months on is offered first.
 * @returns Returns the builder's value.
 */
export function repeatBuilderOf(rule: RepeatRule, start: string): RepeatBuilderValue {
  const weekdays: ReadonlyArray<Weekday> = rule.weekdays.length === 0 ? [weekdayOf(start)] : rule.weekdays;
  return {
    repeat: {
      frequency: frequencies[rule.frequency],
      interval: rule.interval,
      weekdays: weekdays.map(
        (day: Weekday): CalendarWeekday => calendarWeekdays[weekdaysInOrder.indexOf(day)] ?? CalendarWeekday.Monday,
      ),
      monthly: rule.weekOfMonth === undefined ? MonthlyRepeat.DayOfMonth : MonthlyRepeat.WeekdayOfMonth,
    },
    end:
      rule.until === undefined
        ? { choice: RepeatEndChoice.Never, count: 1, until: addMonths(start, 3) }
        : { choice: RepeatEndChoice.OnDate, count: 1, until: rule.until },
  };
}
