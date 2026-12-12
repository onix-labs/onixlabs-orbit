import type { CivilDate } from '../time/civil-date';
import { dayNumber } from '../time/day-number';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import type { RecurrenceRule } from '../models/recurrence-rule';

/**
 * How many of a rule's periods (days, weeks, months or years, times its interval) end, with every
 * occurrence in them, before a day: those an expansion may skip when it needs no COUNT. Never too
 * many: each bound leaves a period's margin, so the answer may be a little low but not high.
 * @param rule The rule.
 * @param first The series' first date.
 * @param day The first day whose occurrences matter.
 * @param spanDays How many days an occurrence lasts, rounded up.
 * @returns Returns the number of periods, zero or more.
 */
export function periodsBefore(rule: RecurrenceRule, first: CivilDate, day: CivilDate, spanDays: number): number {
  const interval: number = Math.max(1, rule.interval);
  let periods: number;
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily:
      periods = (dayNumber(day) - dayNumber(first) - spanDays) / interval;
      break;
    case RecurrenceFrequency.Weekly:
      // A week's dates run to six days after the week of the first date starts, at most.
      periods = (dayNumber(day) - dayNumber(first) - 6 - spanDays) / (7 * interval);
      break;
    case RecurrenceFrequency.Monthly:
      periods = (day.year * 12 + day.month - (first.year * 12 + first.month) - 2 - Math.ceil(spanDays / 28)) / interval;
      break;
    case RecurrenceFrequency.Yearly:
      periods = (day.year - first.year - 2 - Math.ceil(spanDays / 365)) / interval;
      break;
  }
  return Math.max(0, Math.floor(periods) - 1);
}
