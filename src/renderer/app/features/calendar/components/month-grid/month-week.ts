import type { MonthBar } from './month-bar';
import type { MonthDay } from './month-day';

/**
 * A week of the month view: its days, and the bars of the events that cover more than a day.
 */
export interface MonthWeek {
  readonly key: string;
  /** The week's grid rows: the dates, a row per lane of bars, then the rest of the events. */
  readonly rows: string;
  readonly days: ReadonlyArray<MonthDay>;
  readonly bars: ReadonlyArray<MonthBar>;
}
