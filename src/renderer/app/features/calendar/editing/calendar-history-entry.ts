import type { CalendarStep } from './calendar-step';

/**
 * A change the user can take back: what puts it back, and what does it again.
 */
export interface CalendarHistoryEntry {
  /** What the change was, for "Undo Move Lunch": "Move Lunch". */
  readonly label: string;
  readonly undo: CalendarStep;
  readonly redo: CalendarStep;
}
