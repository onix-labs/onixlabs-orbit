import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * A timed occurrence as drawn in a day column, its place given as percentages of the column.
 */
export interface TimeGridBlock {
  readonly key: string;
  /** The occurrence's key, the same in every column it crosses. */
  readonly occurrenceKey: string;
  readonly occurrence: CalendarOccurrence;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly top: string;
  readonly height: string;
  readonly left: string;
  readonly width: string;
  readonly time: string;
  readonly colorClass: string;
  readonly ariaLabel: string;
  readonly isDraggable: boolean;
  readonly isTentative: boolean;
  readonly isShort: boolean;
}
