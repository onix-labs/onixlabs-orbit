import type { AttendeeDraft } from './attendee-draft';
import type { CalendarColor } from './calendar-color';
import type { CalendarId } from './calendar-id';
import type { RecurrenceRule } from './recurrence-rule';
import type { ShowAs } from './show-as';

/**
 * What the event dialog, or an agent, asks Orbit to save.
 */
export interface EventDraft {
  readonly calendarId: CalendarId;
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
  readonly attendees: ReadonlyArray<AttendeeDraft>;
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
  /** Asks Outlook for a Teams link, or Google for a Meet link, when the event is saved. */
  readonly addVideoCall?: boolean | undefined;
  /**
   * For a meeting on one of Orbit's own calendars: the mail account the invitations are sent
   * from, which becomes the organiser.
   */
  readonly organizerAccountId?: string | undefined;
}
