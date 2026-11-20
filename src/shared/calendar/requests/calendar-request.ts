import type { CalendarId } from '../models/calendar-id';

/**
 * Names one calendar.
 */
export interface CalendarRequest {
  readonly calendarId: CalendarId;
}
