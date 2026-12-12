import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An event drawn as one bar across the days of a week it covers: an all-day event, or a timed one
 * that runs past midnight.
 */
export interface MonthBar {
  readonly key: string;
  readonly occurrenceKey: string;
  readonly occurrence: CalendarOccurrence;
  readonly label: string;
  readonly colorClass: string;
  /** Where it sits in the week's grid, such as `2 / span 3`. */
  readonly gridColumn: string;
  readonly gridRow: number;
  readonly isTentative: boolean;
  readonly isDraggable: boolean;
  /** An all-day event can be stretched at an end shown in this week. */
  readonly canStretchStart: boolean;
  readonly canStretchEnd: boolean;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}
