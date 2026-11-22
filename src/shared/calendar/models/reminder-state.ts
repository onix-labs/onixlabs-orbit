/**
 * Where a reminder in the calendar's list stands.
 */
export enum ReminderState {
  /** Shown, and its event hasn't ended. */
  Due = 'due',
  /** Put off until a later time. */
  Snoozed = 'snoozed',
  /** Its event began while Orbit was away (asleep, or not running). */
  Missed = 'missed',
}
