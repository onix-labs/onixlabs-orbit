import type { RepeatEndChoice } from './repeat-end-choice';

/**
 * When a repeat stops, as the dialog's fields hold it.
 */
export interface RepeatEnd {
  readonly choice: RepeatEndChoice;
  readonly count: number;
  /** `YYYY-MM-DD`, the last day an occurrence may fall on. */
  readonly until: string;
}
