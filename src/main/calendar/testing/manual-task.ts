import type { ScheduledTask } from '../support/scheduled-task';

/**
 * A task waiting in a {@link ManualScheduler}.
 */
export interface ManualTask {
  readonly delay: number;
  readonly task: ScheduledTask;
  isCancelled: boolean;
}
