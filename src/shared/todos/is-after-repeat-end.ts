import type { RepeatRule } from './repeat-rule';

/**
 * Whether a day falls after a repeat has stopped, so no occurrence is due on it.
 * @param rule How it repeats.
 * @param date The day, as `YYYY-MM-DD`.
 * @returns Returns `true` when the repeat ended before it.
 */
export function isAfterRepeatEnd(rule: RepeatRule, date: string): boolean {
  return rule.until !== undefined && date > rule.until;
}
