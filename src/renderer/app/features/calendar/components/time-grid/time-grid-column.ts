import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { TimeGridBlock } from './time-grid-block';
import type { TimeGridChip } from './time-grid-chip';
import type { TimeGridTodo } from './time-grid-todo';

/**
 * One day of the time grid.
 */
export interface TimeGridColumn {
  readonly key: string;
  readonly date: CivilDate;
  readonly weekday: string;
  readonly dayNumber: string;
  readonly ariaLabel: string;
  readonly isToday: boolean;
  readonly isWorkingDay: boolean;
  readonly allDay: ReadonlyArray<TimeGridChip>;
  readonly blocks: ReadonlyArray<TimeGridBlock>;
  /** To-dos due on the day, in the all-day row. */
  readonly dayTodos: ReadonlyArray<TimeGridTodo>;
  /** To-dos due at a time, placed at it. */
  readonly timedTodos: ReadonlyArray<TimeGridTodo>;
}
