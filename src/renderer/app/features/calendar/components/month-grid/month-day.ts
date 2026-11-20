import type { CivilDate } from '@shared/calendar/time/civil-date';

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
  /** "+2 more", or empty when everything fits. */
  readonly more: string;
}
