import type { CalendarId } from '@shared/calendar/models/calendar-id';

import type { SimpleRepeat } from './simple-repeat';

/**
 * The input of `calendar.add-event`: an event with nobody else invited.
 */
export interface AddEventInput {
  readonly title: string;
  readonly start: string;
  readonly end: string;
  readonly timeZone?: string | undefined;
  readonly location?: string | undefined;
  readonly notes?: string | undefined;
  readonly onlineMeetingUrl?: string | undefined;
  readonly reminderMinutes?: number | undefined;
  readonly calendarId?: CalendarId | undefined;
  readonly repeat?: SimpleRepeat | undefined;
}
