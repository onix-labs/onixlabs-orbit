/**
 * Reminders missed while Orbit wasn't running or the computer slept, shown together.
 */
export interface TodoReminderSummary {
  readonly count: number;
  /** The first few titles, oldest reminder first. */
  readonly titles: ReadonlyArray<string>;
}
