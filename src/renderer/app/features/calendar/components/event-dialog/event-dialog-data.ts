import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';

import type { EventPrefill } from './event-prefill';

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
  /**
   * For one occurrence of an Outlook or Google series: the series' repeat, fetched when the event
   * was opened, so it can be shown and changed. Absent when it couldn't be fetched (offline).
   */
  readonly seriesRule?: RecurrenceRule | undefined;
  /** The occurrence the user opened, for a repeating event. */
  readonly occurrence?: CalendarOccurrence | undefined;
  /** A new event's start and end: ISO instants, or dates when all-day. */
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
  /** For a new event handed over by another part (an email): what it starts with. */
  readonly prefill?: EventPrefill | undefined;
}
