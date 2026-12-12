import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import type { Weekday } from './weekday';
import { weekdayOf } from './weekday-of';
import { weekdaysInOrder } from './weekdays-in-order';

const units: Readonly<Record<RepeatFrequency, string>> = {
  [RepeatFrequency.Daily]: 'day',
  [RepeatFrequency.Weekly]: 'week',
  [RepeatFrequency.Monthly]: 'month',
  [RepeatFrequency.Yearly]: 'year',
};

const places: ReadonlyMap<number, string> = new Map<number, string>([
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [-1, 'last'],
]);

/**
 * Says how a to-do repeats, in words: "Every day", "Every 2 weeks on Monday and Thursday", "Every
 * month on the first Monday, until 2027-03-01".
 * @param rule How it repeats.
 * @param due The day it is due, as `YYYY-MM-DD`, which names the weekday of a monthly rule.
 * @returns Returns the words.
 */
export function describeRepeat(rule: RepeatRule, due?: string): string {
  const until: string = rule.until === undefined ? '' : `, until ${rule.until}`;
  return `${describeEvery(rule, due)}${until}`;
}

function describeEvery(rule: RepeatRule, due: string | undefined): string {
  const unit: string = units[rule.frequency];
  const every: string = rule.interval === 1 ? `Every ${unit}` : `Every ${String(rule.interval)} ${unit}s`;
  if (rule.weekOfMonth !== undefined && rule.frequency !== RepeatFrequency.Weekly) {
    const place: string = places.get(rule.weekOfMonth) ?? '';
    const weekday: string = due === undefined ? 'weekday' : capitalise(weekdayOf(due));
    return `${every} on the ${place} ${weekday}`;
  }
  if (rule.frequency !== RepeatFrequency.Weekly || rule.weekdays.length === 0) {
    return every;
  }
  const days: ReadonlyArray<string> = [...rule.weekdays]
    .sort((first: Weekday, second: Weekday): number => order(first) - order(second))
    .map(capitalise);
  const list: string = days.length === 1 ? (days[0] ?? '') : `${days.slice(0, -1).join(', ')} and ${days.at(-1) ?? ''}`;
  return `${every} on ${list}`;
}

function capitalise(day: Weekday): string {
  return day.charAt(0).toUpperCase() + day.slice(1);
}

// Monday first, as a UK week reads.
function order(day: Weekday): number {
  return (weekdaysInOrder.indexOf(day) + 6) % 7;
}
