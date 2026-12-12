import type { AttendeeDraft } from './attendee-draft';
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
  readonly onlineMeetingUrl: string;
  readonly isAllDay: boolean;
  readonly start: string;
  readonly end: string;
  readonly timeZone: string;
  readonly recurrence?: RecurrenceRule | undefined;
  readonly attendees: ReadonlyArray<AttendeeDraft>;
  readonly reminderMinutes?: number | undefined;
  /** Further reminders beside the first, minutes before the start. */
  readonly moreReminderMinutes?: ReadonlyArray<number> | undefined;
  /** How the time shows to others looking for a free slot; `undefined` when the server says nothing (busy). */
  readonly showAs?: ShowAs | undefined;
  /** Details hidden from people who share the calendar. */
  readonly isPrivate?: boolean | undefined;
  /** Asks Outlook for a Teams link, or Google for a Meet link, when the event is saved. */
  readonly addVideoCall?: boolean | undefined;
  /**
   * For a meeting on one of Orbit's own calendars: the mail account the invitations are sent
   * from, which becomes the organiser.
   */
  readonly organizerAccountId?: string | undefined;
}
