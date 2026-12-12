import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import { Weekday as TodoWeekday } from '@shared/todos/weekday';

const frequencies: ReadonlyMap<RepeatFrequency, RecurrenceFrequency> = new Map<RepeatFrequency, RecurrenceFrequency>([
  [RepeatFrequency.Daily, RecurrenceFrequency.Daily],
  [RepeatFrequency.Weekly, RecurrenceFrequency.Weekly],
  [RepeatFrequency.Monthly, RecurrenceFrequency.Monthly],
  [RepeatFrequency.Yearly, RecurrenceFrequency.Yearly],
]);

const weekdays: ReadonlyMap<TodoWeekday, Weekday> = new Map<TodoWeekday, Weekday>([
  [TodoWeekday.Sunday, Weekday.Sunday],
  [TodoWeekday.Monday, Weekday.Monday],
  [TodoWeekday.Tuesday, Weekday.Tuesday],
  [TodoWeekday.Wednesday, Weekday.Wednesday],
  [TodoWeekday.Thursday, Weekday.Thursday],
  [TodoWeekday.Friday, Weekday.Friday],
  [TodoWeekday.Saturday, Weekday.Saturday],
]);

/**
 * The calendar's repeat for a repeat read by quick add ("every monday", "every 2 weeks").
 * @param repeat The repeat quick add read.
 * @param weekStart The first day of the user's week.
 * @returns Returns the rule.
 */
export function recurrenceOfRepeat(repeat: RepeatRule, weekStart: Weekday): RecurrenceRule {
  return {
    frequency: frequencies.get(repeat.frequency) ?? RecurrenceFrequency.Weekly,
    interval: repeat.interval,
    byDay: repeat.weekdays.flatMap((weekday: TodoWeekday): ReadonlyArray<RecurrenceDay> => {
      const day: Weekday | undefined = weekdays.get(weekday);
      return day === undefined ? [] : [{ weekday: day }];
    }),
    byMonthDay: [],
    byMonth: [],
    bySetPosition: [],
    weekStart,
  };
}
