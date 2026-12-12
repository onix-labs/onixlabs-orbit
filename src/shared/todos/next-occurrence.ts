import { addDays } from './add-days';
import { addMonths } from './add-months';
import { nthWeekdayOfMonth } from './nth-weekday-of-month';
import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { Weekday } from './weekday';
import { weekdayOf } from './weekday-of';
import { weekdaysInOrder } from './weekdays-in-order';

/**
 * Works out when a repeating to-do is next due, after the occurrence that is due on `due`. The
 * time of day and time zone carry over.
 * @param due When the current occurrence is due.
 * @param rule How it repeats.
 * @returns Returns when the next occurrence is due.
 */
export function nextOccurrence(due: TodoDue, rule: RepeatRule): TodoDue {
  const interval: number = Math.max(1, Math.floor(rule.interval));
  let date: string;
  switch (rule.frequency) {
    case RepeatFrequency.Daily:
      date = addDays(due.date, interval);
      break;
    case RepeatFrequency.Weekly:
      date = rule.weekdays.length === 0 ? addDays(due.date, 7 * interval) : nextWeekday(due.date, rule, interval);
      break;
    case RepeatFrequency.Monthly:
      date = onMonth(due.date, rule, interval);
      break;
    case RepeatFrequency.Yearly:
      date = onMonth(due.date, rule, 12 * interval);
      break;
  }
  return { ...due, date };
}

// The same day of the month, or the same weekday at the same place in it ("the first Monday").
function onMonth(date: string, rule: RepeatRule, months: number): string {
  if (rule.weekOfMonth === undefined) {
    return addMonths(date, months);
  }
  return nthWeekdayOfMonth(addMonths(`${date.slice(0, 8)}01`, months), weekdayOf(date), rule.weekOfMonth);
}

// Weeks run Monday to Sunday, as in the UK. Only every `interval`-th week (counting the current one
// as week 0) has occurrences.
function nextWeekday(date: string, rule: RepeatRule, interval: number): string {
  const wanted: ReadonlySet<Weekday> = new Set<Weekday>(rule.weekdays);
  const sinceMonday: number = (weekdaysInOrder.indexOf(weekdayOf(date)) + 6) % 7;
  for (let offset: number = 1; offset <= 7 * interval + 7; offset++) {
    const candidate: string = addDays(date, offset);
    const week: number = Math.floor((sinceMonday + offset) / 7);
    if (wanted.has(weekdayOf(candidate)) && week % interval === 0) {
      return candidate;
    }
  }
  return addDays(date, 7 * interval);
}
