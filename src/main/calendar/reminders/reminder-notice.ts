/**
 * A reminder to show the user.
 */
export interface ReminderNotice {
  /** Names the occurrence and its reminder, for snoozing. */
  readonly key: string;
  readonly title: string;
  readonly start: string;
  readonly isAllDay: boolean;
  readonly location: string;
  readonly onlineMeetingUrl: string;
  /** Minutes until it starts (0 or less once it has). */
  readonly minutesUntil: number;
}
