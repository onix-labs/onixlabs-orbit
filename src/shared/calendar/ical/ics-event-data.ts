import type { CalendarAttendee } from '../models/calendar-attendee';
import type { CalendarPerson } from '../models/calendar-person';
import type { RecurrenceRule } from '../models/recurrence-rule';
import type { ResponseStatus } from '../models/response-status';

/**
 * A VEVENT in Orbit's terms: what Orbit reads from, and writes to, iCalendar text.
 */
export interface IcsEventData {
  readonly uid: string;
  readonly title: string;
  readonly location: string;
  readonly notes: string;
  readonly onlineMeetingUrl: string;
  readonly isAllDay: boolean;
  readonly start: string;
  readonly end: string;
  readonly timeZone: string;
  readonly recurrence?: RecurrenceRule | undefined;
  readonly exceptionDates: ReadonlyArray<string>;
  /** Extra starts added to the series (RDATE), as event times. */
  readonly recurrenceDates?: ReadonlyArray<string> | undefined;
  readonly recurrenceId?: string | undefined;
  readonly attendees: ReadonlyArray<CalendarAttendee>;
  readonly organizer?: CalendarPerson | undefined;
  readonly reminderMinutes?: number | undefined;
  readonly sequence: number;
  readonly isCancelled: boolean;
  /** The user's own answer, found by matching their addresses among the attendees. */
  readonly myResponse: ResponseStatus;
  /** Someone else organised it and invited the user. */
  readonly isInvitation: boolean;
}
