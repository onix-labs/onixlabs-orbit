import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';

/**
 * The user changed how an event repeats. A server is sent the repeat only when one of these is
 * queued, so a change to anything else never touches a series' pattern.
 */
export interface RepeatChange {
  /** The new rule; `undefined` when the event no longer repeats. */
  readonly rule?: RecurrenceRule | undefined;
}
