import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { YearDay } from './year-day';

/**
 * One of the twelve small months of the year view.
 */
export interface YearMonth {
  readonly key: string;
  readonly first: CivilDate;
  readonly heading: string;
  readonly days: ReadonlyArray<YearDay>;
}
