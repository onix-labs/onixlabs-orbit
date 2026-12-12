import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { ShownTodo } from '../../layout/shown-todo';
import type { MonthChip } from './month-chip';

/**
 * A day of the month view, with the events of that day alone (those over several days are bars).
 */
export interface MonthDay {
  readonly key: string;
  readonly date: CivilDate;
  /** Its column in the week, from 1. */
  readonly column: number;
  readonly label: string;
  readonly ariaLabel: string;
  readonly isInMonth: boolean;
  readonly isToday: boolean;
  readonly chips: ReadonlyArray<MonthChip>;
  /** The to-dos due on it, while the calendar shows to-dos. */
  readonly todos: ReadonlyArray<ShownTodo>;
  /** "+2 more", or empty when everything fits. */
  readonly more: string;
}
