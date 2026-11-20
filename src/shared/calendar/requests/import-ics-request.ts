import type { CalendarId } from '../models/calendar-id';

/**
 * Imports an .ics file's events into a calendar.
 */
export interface ImportIcsRequest {
  readonly calendarId: CalendarId;
  readonly text: string;
}
