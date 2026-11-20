import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * An occurrence as actions answer with it: plain data an AI model can read.
 */
export interface ActionEvent {
  readonly eventId: CalendarEventId;
  readonly calendarId: CalendarId;
  readonly calendarName: string;
  readonly title: string;
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
  readonly location: string;
  readonly onlineMeetingUrl: string;
  readonly isRecurring: boolean;
  readonly occurrenceStart?: string | undefined;
  readonly isInvitation: boolean;
  readonly myResponse: ResponseStatus;
  readonly hasAttendees: boolean;
}
