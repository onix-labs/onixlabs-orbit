import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { Weekday } from '@shared/calendar/time/weekday';

/**
 * What a quick-add line can't say for itself: when it is typed, the calendar it goes in, and the
 * user's zone, first day of the week and usual reminder.
 */
export interface QuickAddOptions {
  readonly now: Date;
  readonly calendarId: CalendarId;
  readonly timeZone: string;
  readonly weekStart: Weekday;
  readonly reminderMinutes?: number | undefined;
}
