import type { CivilDate } from '@shared/calendar/time/civil-date';

/**
 * One day of a month in the year view. Days outside the month leave their place empty.
 */
export interface YearDay {
  readonly key: string;
  readonly date: CivilDate;
  readonly label: string;
  readonly ariaLabel: string;
  readonly isInMonth: boolean;
  readonly isToday: boolean;
  /** 0 for a free day, then 1, 2 or 3 as the day fills up. */
  readonly busyLevel: number;
}
