import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';

/**
 * A calendar in the calendar list.
 */
export interface CalendarRow {
  readonly calendar: CalendarSummary;
  readonly colorClass: string;
  readonly toggleLabel: string;
  readonly canRemove: boolean;
}
