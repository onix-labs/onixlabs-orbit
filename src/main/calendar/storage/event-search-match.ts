import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

/**
 * One event a search found, with the rest of its series: every row sharing its calendar and UID
 * (the series, its changed occurrences, or the occurrences a provider expanded), so it is shown
 * once, at its nearest date.
 */
export interface EventSearchMatch {
  readonly events: ReadonlyArray<CalendarEvent>;
  /** When its earliest row starts, in milliseconds since the epoch (a bound, a day early for a date). */
  readonly earliest: number;
  /** When its last occurrence ends at the latest; `undefined` for a series that never ends. */
  readonly latest: number | undefined;
}
