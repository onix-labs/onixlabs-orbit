import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday as CalendarWeekday } from '@shared/calendar/time/weekday';
import { weekdaysInOrder as calendarWeekdays } from '@shared/calendar/time/weekdays-in-order';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import { Weekday } from '@shared/todos/weekday';
import { weekdaysInOrder } from '@shared/todos/weekdays-in-order';

import { MonthlyRepeat } from '../../../shared/ui/repeat-builder/monthly-repeat';
import type { RepeatBuilderValue } from '../../../shared/ui/repeat-builder/repeat-builder-value';
import { RepeatEndChoice } from '../../../shared/ui/repeat-builder/repeat-end-choice';

const frequencies: Readonly<Record<RecurrenceFrequency, RepeatFrequency>> = {
  [RecurrenceFrequency.Daily]: RepeatFrequency.Daily,
  [RecurrenceFrequency.Weekly]: RepeatFrequency.Weekly,
  [RecurrenceFrequency.Monthly]: RepeatFrequency.Monthly,
  [RecurrenceFrequency.Yearly]: RepeatFrequency.Yearly,
};

/**
 * The to-do repeat the shared repeat builder stands for. "On the first Monday" takes its place in
 * the month from the due day; an end day that isn't a date is left out.
 * @param value The builder's value.
 * @param start The day it is due (or today), as `YYYY-MM-DD`.
 * @returns Returns the repeat.
 */
export function repeatRuleOfBuilder(value: RepeatBuilderValue, start: string): RepeatRule {
  const frequency: RepeatFrequency = frequencies[value.repeat.frequency];
  const day: CivilDate | undefined = parseCivilDate(start);
  const isMonthly: boolean = frequency === RepeatFrequency.Monthly || frequency === RepeatFrequency.Yearly;
  const weekOfMonth: number | undefined =
    isMonthly && value.repeat.monthly === MonthlyRepeat.WeekdayOfMonth && day !== undefined
      ? weekdayOrdinal(day)
      : undefined;
  const until: string | undefined =
    value.end.choice === RepeatEndChoice.OnDate && parseCivilDate(value.end.until) !== undefined
      ? value.end.until
      : undefined;
  return {
    frequency,
    interval: value.repeat.interval,
    weekdays:
      frequency === RepeatFrequency.Weekly
        ? value.repeat.weekdays.map(
            (weekday: CalendarWeekday): Weekday => weekdaysInOrder[calendarWeekdays.indexOf(weekday)] ?? Weekday.Monday,
          )
        : [],
    ...(weekOfMonth === undefined ? {} : { weekOfMonth }),
    ...(until === undefined ? {} : { until }),
  };
}
