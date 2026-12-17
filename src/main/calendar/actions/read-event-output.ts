import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import type { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * The answer of `calendar.read-event`: one event in full, as plain data an AI model can read.
 */
export interface ReadEventOutput {
  readonly eventId: CalendarEventId;
  readonly calendarName: string;
  readonly title: string;
  /** An ISO instant, or `YYYY-MM-DD` for an all-day event. */
  readonly start: string;
  /** Exclusive, like the event's own end. */
  readonly end: string;
  readonly isAllDay: boolean;
  /** The IANA time zone it was planned in. */
  readonly timeZone: string;
  readonly location: string;
  readonly onlineMeetingUrl: string;
  readonly isRecurring: boolean;
  readonly occurrenceStart?: string | undefined;
  readonly organizer?: CalendarPerson | undefined;
  readonly attendees: ReadonlyArray<CalendarAttendee>;
  readonly notes: string;
  readonly isInvitation: boolean;
  readonly myResponse: ResponseStatus;
}
