import type { CancelTask } from '../support/cancel-task';
import type { ScheduledTask } from '../support/scheduled-task';
import { TaskScheduler } from '../support/task-scheduler';
import type { ManualTask } from './manual-task';

/**
 * A {@link TaskScheduler} that runs nothing until the test says so.
 */
export class ManualScheduler extends TaskScheduler {
  public readonly tasks: Array<ManualTask> = [];

  public after(delay: number, task: ScheduledTask): CancelTask {
    const entry: ManualTask = { delay, task, isCancelled: false };
    this.tasks.push(entry);
    return (): void => {
      entry.isCancelled = true;
    };
  }

  /** Runs every task waiting, once. */
  public runAll(): void {
    const waiting: ReadonlyArray<ManualTask> = this.tasks.splice(0);
    for (const entry of waiting) {
      if (!entry.isCancelled) {
        entry.task();
      }
    }
  }
}
