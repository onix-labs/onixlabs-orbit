import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

import type { DayDragKind } from './day-drag-kind';

/**
 * A drag by whole days under way: which occurrence, from which of the view's days, and over which
 * one the pointer now is.
 */
export interface DayDragState {
  readonly kind: DayDragKind;
  readonly pointerId: number;
  readonly occurrence: CalendarOccurrence;
  readonly originIndex: number;
  readonly index: number;
  readonly hasMoved: boolean;
  /** ⌥ is held: a copy goes to the new days. */
  readonly isCopy: boolean;
}
