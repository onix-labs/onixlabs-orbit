import type { CalendarColor } from '@shared/calendar/models/calendar-color';

/**
 * The name and colour the user chose for a calendar.
 */
export interface EditCalendarResult {
  readonly name: string;
  readonly color: CalendarColor;
}
