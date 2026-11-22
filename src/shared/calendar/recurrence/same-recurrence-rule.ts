import type { RecurrenceRule } from '../models/recurrence-rule';
import { formatRecurrenceRule } from './format-recurrence-rule';

/**
 * Whether two repeat rules describe the same repeat (both absent counts as the same). Compared by
 * their RRULE text, so the order of fields never matters.
 * @param left One rule.
 * @param right The other.
 * @returns Returns true when they are the same.
 */
export function sameRecurrenceRule(left: RecurrenceRule | undefined, right: RecurrenceRule | undefined): boolean {
  if (left === undefined || right === undefined) {
    return left === right;
  }
  return formatRecurrenceRule(left) === formatRecurrenceRule(right);
}
