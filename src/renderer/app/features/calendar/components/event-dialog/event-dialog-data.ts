import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';

/**
 * What the event dialog opens with: an event to change, or the times of a new one.
 */
export interface EventDialogData {
  readonly calendars: ReadonlyArray<CalendarSummary>;
  readonly settings: CalendarSettings;
  /** The zone the user sees the calendar in. */
  readonly timeZone: string;
  readonly defaultCalendarId: CalendarId;
  readonly event?: CalendarEvent | undefined;
  /** The occurrence the user opened, for a repeating event. */
  readonly occurrence?: CalendarOccurrence | undefined;
  /** A new event's start and end: ISO instants, or dates when all-day. */
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
}
