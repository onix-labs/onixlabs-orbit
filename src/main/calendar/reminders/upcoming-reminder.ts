import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * A reminder due soon: when it fires, and for what.
 */
export interface UpcomingReminder {
  readonly key: string;
  /** Names the occurrence, shared by each of its reminders (a day before, ten minutes before). */
  readonly occurrenceKey: string;
  /** Minutes before the start; `undefined` for an occurrence with no reminder. */
  readonly lead: number | undefined;
  readonly fireAt: number;
  readonly start: number;
  readonly occurrence: CalendarOccurrence;
}
