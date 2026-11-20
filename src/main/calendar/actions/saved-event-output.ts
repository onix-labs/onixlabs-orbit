import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';

/**
 * The answer of an action that saved an event.
 */
export interface SavedEventOutput {
  readonly eventId: CalendarEventId;
  readonly calendarId: CalendarId;
  readonly title: string;
  readonly start: string;
  readonly end: string;
}
