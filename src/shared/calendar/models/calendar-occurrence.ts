import type { CalendarColor } from './calendar-color';
import type { CalendarEventId } from './calendar-event-id';
import type { CalendarId } from './calendar-id';
import type { ResponseStatus } from './response-status';
import type { ShowAs } from './show-as';

/**
 * One occurrence of an event, as the calendar views draw it: a single event, or one date of a
 * repeating series.
 */
export interface CalendarOccurrence {
  readonly eventId: CalendarEventId;
  readonly calendarId: CalendarId;
  readonly uid: string;
  /** For an occurrence of a series: its original start, which names it. */
  readonly occurrenceStart?: string | undefined;
  readonly title: string;
  readonly location: string;
  readonly onlineMeetingUrl: string;
  readonly isAllDay: boolean;
  readonly start: string;
  readonly end: string;
  readonly timeZone: string;
  readonly isRecurring: boolean;
  readonly isInvitation: boolean;
  readonly myResponse: ResponseStatus;
  readonly hasAttendees: boolean;
  readonly reminderMinutes?: number | undefined;
  /** Further reminders beside the first, minutes before the start. */
  readonly moreReminderMinutes?: ReadonlyArray<number> | undefined;
  readonly color: CalendarColor;
  /** The event's labels, shown beside its title. */
  readonly categories?: ReadonlyArray<string> | undefined;
  /**
   * The colour of its first category that has one (`#rrggbb`), from the account's category list,
   * drawn instead of {@link color} when the event has no colour of its own.
   */
  readonly categoryColor?: string | undefined;
  readonly isReadOnly: boolean;
  /** The user changed it, but the change could not be saved to their account. */
  readonly isUnsaved?: boolean | undefined;
  /** How the time shows to others; `undefined` for busy. */
  readonly showAs?: ShowAs | undefined;
  /** Its repeat has parts Orbit can't follow, so its dates may be shown wrongly. */
  readonly isRepeatApproximate?: boolean | undefined;
}
