/**
 * When a to-do shown on the calendar is due: a day, and optionally a time of day in a zone. The
 * calendar's own copy of the to-dos part's shape, so neither part depends on the other.
 */
export interface CalendarTodoDue {
  /** The day, as `YYYY-MM-DD`. */
  readonly date: string;
  /** The time of day, as `HH:MM`, or none for the whole day. */
  readonly time?: string | undefined;
  /** The IANA zone the time is in, or none for the computer's own. */
  readonly timeZone?: string | undefined;
}
