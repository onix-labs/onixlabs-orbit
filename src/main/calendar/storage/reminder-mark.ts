/**
 * What has happened to one reminder: shown, snoozed, missed while Orbit was away, or dismissed.
 */
export interface ReminderMark {
  readonly firedAt?: number | undefined;
  readonly snoozedUntil?: number | undefined;
  /** Shown late, in the "while you were away" summary, as its event had already begun. */
  readonly wasMissed: boolean;
  readonly dismissedAt?: number | undefined;
}
