import type { CalendarId } from '@shared/calendar/models/calendar-id';

/**
 * The input of `calendar.list-events`.
 */
export interface ListEventsInput {
  readonly start: string;
  readonly end: string;
  readonly calendarIds?: ReadonlyArray<CalendarId> | undefined;
}
