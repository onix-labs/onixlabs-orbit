import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An all-day occurrence in the row above the hours: one bar across the days it covers.
 */
export interface TimeGridChip {
  readonly key: string;
  readonly occurrenceKey: string;
  readonly occurrence: CalendarOccurrence;
  readonly colorClass: string;
  /** Where it sits in the row's grid, such as `2 / span 3`. */
  readonly gridColumn: string;
  readonly gridRow: number;
  readonly isDraggable: boolean;
  readonly canStretchStart: boolean;
  readonly canStretchEnd: boolean;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}
