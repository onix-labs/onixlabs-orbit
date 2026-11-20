import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';

/**
 * The calendars an .ics file can be imported into.
 */
export interface AddCalendarData {
  readonly calendars: ReadonlyArray<CalendarSummary>;
}
