import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * One day button of the mini month.
 */
export interface MiniMonthCell {
  readonly key: string;
  readonly date: CivilDate;
  readonly label: string;
  readonly ariaLabel: string;
  readonly isInMonth: boolean;
  readonly isToday: boolean;
  readonly isSelected: boolean;
}
