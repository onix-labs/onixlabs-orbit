import type { CalendarColor } from '../models/calendar-color';

/**
 * Makes a new calendar of Orbit's own.
 */
export interface CreateCalendarRequest {
  readonly name: string;
  readonly color: CalendarColor;
}
