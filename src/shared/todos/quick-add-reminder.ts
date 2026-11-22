import type { QuickAddReminderKind } from './quick-add-reminder-kind';

/**
 * A "remind me" phrase quick add understood.
 */
export interface QuickAddReminder {
  readonly kind: QuickAddReminderKind;
  /** For `At`: the time of day, `HH:MM`, on the due day (or the next such time without one). */
  readonly time?: string | undefined;
  /** For `Before` and `In`: how many minutes. */
  readonly minutes?: number | undefined;
}
