import type { RepeatFrequency } from './repeat-frequency';
import type { Weekday } from './weekday';

/**
 * How a to-do repeats: every `interval` days, weeks, months or years. A weekly rule may name the
 * weekdays it falls on ("every Monday and Thursday"); with none, it keeps the due day's weekday.
 * A monthly or yearly rule may fall on the due day's weekday at its place in the month ("the first
 * Monday") rather than on the same day of the month. It may stop after a day.
 */
export interface RepeatRule {
  readonly frequency: RepeatFrequency;
  readonly interval: number;
  readonly weekdays: ReadonlyArray<Weekday>;
  /**
   * For monthly and yearly rules: which of its weekday in the month the to-do falls on, 1 to 4 or
   * -1 for the last. None keeps the day of the month.
   */
  readonly weekOfMonth?: number | undefined;
  /** The last day an occurrence may fall on, as `YYYY-MM-DD`; none repeats for ever. */
  readonly until?: string | undefined;
}
