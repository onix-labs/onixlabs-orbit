import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { ShownTodo } from '../../layout/shown-todo';
import type { MonthChip } from './month-chip';

/**
 * A day of the month grid as drawn.
 */
export interface MonthDay {
  readonly key: string;
  readonly date: CivilDate;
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
