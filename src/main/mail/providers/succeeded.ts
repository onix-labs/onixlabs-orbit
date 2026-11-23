import type { BatchOutcome } from './batch-outcome';
import type { SucceededOutcome } from './succeeded-outcome';

/**
 * The messages a batch changed, leaving out those the service refused.
 * @param outcomes What the batch did to each.
 * @returns Returns those it changed.
 */
export function succeeded(outcomes: ReadonlyArray<BatchOutcome>): ReadonlyArray<SucceededOutcome> {
  return outcomes.flatMap((outcome: BatchOutcome): ReadonlyArray<SucceededOutcome> =>
    outcome.newId === undefined ? [] : [{ message: outcome.message, newId: outcome.newId }],
  );
}
