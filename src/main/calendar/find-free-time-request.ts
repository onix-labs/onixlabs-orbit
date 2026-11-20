import type { CalendarId } from '@shared/calendar/models/calendar-id';

/**
 * Asks for free time.
 */
export interface FindFreeTimeRequest {
  readonly start: string;
  readonly end: string;
  readonly durationMinutes: number;
  readonly workingHoursOnly: boolean;
  /** The calendars whose events count as busy; every visible calendar when omitted. */
  readonly calendarIds?: ReadonlyArray<CalendarId> | undefined;
}
