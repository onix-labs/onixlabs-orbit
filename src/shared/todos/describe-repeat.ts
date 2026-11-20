import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import type { Weekday } from './weekday';
import { weekdaysInOrder } from './weekdays-in-order';

const units: Readonly<Record<RepeatFrequency, string>> = {
  [RepeatFrequency.Daily]: 'day',
  [RepeatFrequency.Weekly]: 'week',
  [RepeatFrequency.Monthly]: 'month',
  [RepeatFrequency.Yearly]: 'year',
};

/**
 * Says how a to-do repeats, in words: "Every day", "Every 2 weeks on Monday and Thursday".
 * @param rule How it repeats.
 * @returns Returns the words.
 */
export function describeRepeat(rule: RepeatRule): string {
  const unit: string = units[rule.frequency];
  const every: string = rule.interval === 1 ? `Every ${unit}` : `Every ${String(rule.interval)} ${unit}s`;
  if (rule.frequency !== RepeatFrequency.Weekly || rule.weekdays.length === 0) {
    return every;
  }
  const days: ReadonlyArray<string> = [...rule.weekdays]
    .sort((first: Weekday, second: Weekday): number => order(first) - order(second))
    .map((day: Weekday): string => day.charAt(0).toUpperCase() + day.slice(1));
  const list: string = days.length === 1 ? (days[0] ?? '') : `${days.slice(0, -1).join(', ')} and ${days.at(-1) ?? ''}`;
  return `${every} on ${list}`;
}

// Monday first, as a UK week reads.
function order(day: Weekday): number {
  return (weekdaysInOrder.indexOf(day) + 6) % 7;
}
