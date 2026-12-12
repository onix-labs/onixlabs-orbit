import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { TimeGridBlock } from './time-grid-block';

/**
 * One day of the time grid.
 */
export interface TimeGridColumn {
  readonly key: string;
  readonly date: CivilDate;
  /** Its column in the all-day row, from 1. */
  readonly column: number;
  readonly weekday: string;
  readonly dayNumber: string;
  readonly ariaLabel: string;
  readonly isToday: boolean;
  readonly isWorkingDay: boolean;
  readonly blocks: ReadonlyArray<TimeGridBlock>;
}
