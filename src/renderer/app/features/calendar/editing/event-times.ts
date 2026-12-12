/**
 * When an event happens: ISO instants, or `YYYY-MM-DD` dates (the end the day after) when all-day.
 */
export interface EventTimes {
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
}
