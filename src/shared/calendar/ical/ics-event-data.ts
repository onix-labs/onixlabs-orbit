import type { CalendarAttendee } from '../models/calendar-attendee';
import type { CalendarColor } from '../models/calendar-color';
import type { CalendarPerson } from '../models/calendar-person';
import type { RecurrenceRule } from '../models/recurrence-rule';
import type { ResponseStatus } from '../models/response-status';
import type { ShowAs } from '../models/show-as';
import type { EventAttachment } from '../models/event-attachment';

/**
 * A VEVENT in Orbit's terms: what Orbit reads from, and writes to, iCalendar text.
 */
export interface IcsEventData {
  readonly uid: string;
  readonly title: string;
  readonly location: string;
  readonly notes: string;
  /** The notes formatted (links, emphasis, lists), as HTML; `undefined` when they are plain text. Never shown unsanitised. */
  readonly notesHtml?: string | undefined;
  readonly onlineMeetingUrl: string;
  readonly isAllDay: boolean;
  readonly start: string;
  readonly end: string;
  readonly timeZone: string;
  /** The zone the event ends in, when not its start's (a flight); `undefined` for the same. */
  readonly endTimeZone?: string | undefined;
  readonly recurrence?: RecurrenceRule | undefined;
  readonly exceptionDates: ReadonlyArray<string>;
  /** Extra starts added to the series (RDATE), as event times. */
  readonly recurrenceDates?: ReadonlyArray<string> | undefined;
  readonly recurrenceId?: string | undefined;
  readonly attendees: ReadonlyArray<CalendarAttendee>;
  readonly organizer?: CalendarPerson | undefined;
  readonly reminderMinutes?: number | undefined;
  /** Further alarms beside the first, minutes before the start. */
  readonly moreReminderMinutes?: ReadonlyArray<number> | undefined;
  /** How the time shows to others looking for a free slot; `undefined` when the server says nothing (busy). */
  readonly showAs?: ShowAs | undefined;
  /** Details hidden from people who share the calendar. */
  readonly isPrivate?: boolean | undefined;
  /** The user's own labels for the event (Outlook categories, iCalendar CATEGORIES). */
  readonly categories?: ReadonlyArray<string> | undefined;
  /** The event's own colour, over its calendar's; `undefined` for the calendar's. */
  readonly color?: CalendarColor | undefined;
  /** The files attached, when the server sends them with the event (Google, iCalendar). */
  readonly attachments?: ReadonlyArray<EventAttachment> | undefined;
  /** The server keeps files with the event that are listed only when asked for (Outlook). */
  readonly hasAttachments?: boolean | undefined;
  readonly sequence: number;
  readonly isCancelled: boolean;
  /** The user's own answer, found by matching their addresses among the attendees. */
  readonly myResponse: ResponseStatus;
  /** Someone else organised it and invited the user. */
  readonly isInvitation: boolean;
}
