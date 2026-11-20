import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * A reminder due soon: when it fires, and for what.
 */
export interface UpcomingReminder {
  readonly key: string;
  readonly fireAt: number;
  readonly start: number;
  readonly occurrence: CalendarOccurrence;
}
