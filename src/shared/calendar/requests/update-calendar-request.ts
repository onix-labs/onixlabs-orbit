import type { CalendarColor } from '../models/calendar-color';
import type { CalendarId } from '../models/calendar-id';

/**
 * Renames, recolours, shows or hides a calendar.
 */
export interface UpdateCalendarRequest {
  readonly calendarId: CalendarId;
  readonly name?: string | undefined;
  readonly color?: CalendarColor | undefined;
  readonly isVisible?: boolean | undefined;
}
