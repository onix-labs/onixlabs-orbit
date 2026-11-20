import type { AttendeeDraft } from './attendee-draft';
import type { CalendarId } from './calendar-id';
import type { RecurrenceRule } from './recurrence-rule';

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
}
