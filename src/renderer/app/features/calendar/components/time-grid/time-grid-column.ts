import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { TimeGridBlock } from './time-grid-block';
import type { TimeGridChip } from './time-grid-chip';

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
}
