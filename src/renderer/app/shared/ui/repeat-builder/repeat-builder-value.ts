import type { CustomRepeat } from './custom-repeat';
import type { RepeatEnd } from './repeat-end';

/**
 * What the repeat builder holds: how something repeats, and when it stops.
 */
export interface RepeatBuilderValue {
  readonly repeat: CustomRepeat;
  readonly end: RepeatEnd;
}
