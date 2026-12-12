import type { CalendarAttendee } from './calendar-attendee';
import type { CalendarColor } from './calendar-color';
import type { CalendarEventId } from './calendar-event-id';
import type { CalendarId } from './calendar-id';
import type { CalendarPerson } from './calendar-person';
import type { RecurrenceRule } from './recurrence-rule';
import type { ResponseStatus } from './response-status';
import type { ShowAs } from './show-as';
import type { EventAttachment } from './event-attachment';

/**
 * One event, or one repeating series, as Orbit keeps it. Instants are stored in UTC with the
 * event's own time zone beside them, so a repeating 09:00 meeting stays at 09:00 on the wall clock
 * when the clocks change.
 */
export interface CalendarEvent {
  readonly id: CalendarEventId;
  readonly calendarId: CalendarId;
  /** The iCalendar UID, shared by everyone invited to the same meeting. */
  readonly uid: string;
  readonly title: string;
  readonly location: string;
  readonly notes: string;
  /** The notes formatted (links, emphasis, lists), as HTML; `undefined` when they are plain text. Never shown unsanitised. */
  readonly notesHtml?: string | undefined;
  /** A Teams, Zoom, Meet or other link; empty when there is none. */
  readonly onlineMeetingUrl: string;
  readonly isAllDay: boolean;
  /** An ISO instant, or `YYYY-MM-DD` for an all-day event. */
  readonly start: string;
  /** Exclusive: an ISO instant, or for an all-day event the day after the last day. */
  readonly end: string;
  /** The IANA time zone the event was planned in. */
  readonly timeZone: string;
  /** The zone the event ends in, when not its start's (a flight); `undefined` for the same. */
  readonly endTimeZone?: string | undefined;
  readonly recurrence?: RecurrenceRule | undefined;
  /** Original starts of occurrences removed from the series. */
  readonly exceptionDates: ReadonlyArray<string>;
  /** Extra starts added to the series beyond its rule (RDATE). */
  readonly recurrenceDates?: ReadonlyArray<string> | undefined;
  /** For a changed occurrence of a series: which occurrence it replaces (its original start). */
  readonly recurrenceId?: string | undefined;
  /** For a provider that expands series itself (Microsoft): this is one occurrence of a series. */
  readonly isSeriesInstance: boolean;
  readonly attendees: ReadonlyArray<CalendarAttendee>;
  readonly organizer?: CalendarPerson | undefined;
  /** Minutes before the start to remind the user; `undefined` for no reminder. */
  readonly reminderMinutes?: number | undefined;
  /** Further reminders beside the first, minutes before the start. */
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
  /** The user's own answer, when someone else invited them. */
  readonly myResponse: ResponseStatus;
  readonly isInvitation: boolean;
  readonly isReadOnly: boolean;
  readonly updatedAt: string;
}
