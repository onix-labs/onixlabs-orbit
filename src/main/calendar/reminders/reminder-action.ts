/**
 * A button on a reminder notification.
 */
export enum ReminderAction {
  /** Opens the meeting's link. */
  Join = 'join',
  SnoozeFive = 'snooze-5',
  SnoozeFifteen = 'snooze-15',
  SnoozeHour = 'snooze-60',
  /** Comes back as the event starts. */
  SnoozeUntilStart = 'snooze-until-start',
}
