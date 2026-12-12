import type { RepeatRule } from './repeat-rule';

/**
 * Writes a repeat as a short code for CSV and Markdown files: `weekly:2:monday+thursday`, with
 * `;week=1` for "the first weekday of the month" and `;until=2027-03-01` for an end.
 * @param rule How it repeats.
 * @returns Returns the code.
 */
export function formatRepeatCode(rule: RepeatRule): string {
  const base: string = `${rule.frequency}:${String(rule.interval)}`;
  const days: string = rule.weekdays.length === 0 ? base : `${base}:${rule.weekdays.join('+')}`;
  const week: string = rule.weekOfMonth === undefined ? '' : `;week=${String(rule.weekOfMonth)}`;
  const until: string = rule.until === undefined ? '' : `;until=${rule.until}`;
  return `${days}${week}${until}`;
}
