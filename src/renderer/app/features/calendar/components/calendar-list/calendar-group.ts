import type { CalendarRow } from './calendar-row';

/**
 * Calendars from one place: Orbit, an account, or subscriptions.
 */
export interface CalendarGroup {
  readonly key: string;
  readonly heading: string;
  readonly rows: ReadonlyArray<CalendarRow>;
  readonly error?: string | undefined;
}
