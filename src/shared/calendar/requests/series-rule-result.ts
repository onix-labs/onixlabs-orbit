import type { RecurrenceRule } from '../models/recurrence-rule';

/**
 * The repeat of an Outlook or Google series, as its account keeps it.
 */
export interface SeriesRuleResult {
  /** Absent when the event is no such occurrence, or the account couldn't be asked. */
  readonly rule?: RecurrenceRule | undefined;
}
