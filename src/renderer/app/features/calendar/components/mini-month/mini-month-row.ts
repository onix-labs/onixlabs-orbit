import type { MiniMonthCell } from './mini-month-cell';

/**
 * One week of the mini month, with its week number.
 */
export interface MiniMonthRow {
  readonly key: string;
  readonly weekNumber: string;
  readonly weekLabel: string;
  readonly cells: ReadonlyArray<MiniMonthCell>;
}
