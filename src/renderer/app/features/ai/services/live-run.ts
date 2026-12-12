import type { RunFinishReason } from '@shared/ai/run-finish-reason';

import type { TranscriptItem } from './transcript-item';

/**
 * What an agent has done so far in a run that has not been saved yet, as transcript lines.
 */
export interface LiveRun {
  readonly items: ReadonlyArray<TranscriptItem>;
  readonly running: boolean;
  /** What went wrong, when the run failed. */
  readonly error: string;
  /** Why the run ended, once it has. */
  readonly finish: RunFinishReason | undefined;
}
