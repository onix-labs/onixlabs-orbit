/**
 * How long a reminder's Snooze puts it off.
 */
export enum SnoozeChoice {
  TenMinutes = 'ten-minutes',
  OneHour = 'one-hour',
  /** Six in the evening today; offered only before five. */
  ThisEvening = 'this-evening',
  /** Tomorrow at the all-day reminder time (nine unless changed in Settings). */
  Tomorrow = 'tomorrow',
}
