import type { RepeatFrequency } from './repeat-frequency';
import type { Weekday } from './weekday';

/**
 * How a to-do repeats: every `interval` days, weeks, months or years. A weekly rule may name the
 * weekdays it falls on ("every Monday and Thursday"); with none, it keeps the due day's weekday.
 */
export interface RepeatRule {
  readonly frequency: RepeatFrequency;
  readonly interval: number;
  readonly weekdays: ReadonlyArray<Weekday>;
}
