import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An occurrence in a month cell, with its time written out.
 */
export interface MonthChip {
  readonly key: string;
  readonly occurrence: CalendarOccurrence;
  readonly label: string;
  readonly colorClass: string;
  readonly isTentative: boolean;
  readonly isDraggable: boolean;
}
