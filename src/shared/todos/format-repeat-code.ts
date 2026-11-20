import type { RepeatRule } from './repeat-rule';

/**
 * Writes a repeat as a short code for CSV and Markdown files: `weekly:2:monday+thursday`.
 * @param rule How it repeats.
 * @returns Returns the code.
 */
export function formatRepeatCode(rule: RepeatRule): string {
  const base: string = `${rule.frequency}:${String(rule.interval)}`;
  return rule.weekdays.length === 0 ? base : `${base}:${rule.weekdays.join('+')}`;
}
