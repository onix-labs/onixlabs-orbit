/**
 * When a to-do is due: a day, and optionally a time of day in a time zone.
 */
export interface TodoDue {
  /** The day, as `YYYY-MM-DD`. */
  readonly date: string;
  /** The time of day, as `HH:MM`, or none for the whole day. */
  readonly time?: string | undefined;
  /** The IANA time zone the time is in, such as `Europe/London`, or none for the computer's own. */
  readonly timeZone?: string | undefined;
}
