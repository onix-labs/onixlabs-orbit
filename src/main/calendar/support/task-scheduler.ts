import type { CancelTask } from './cancel-task';
import type { ScheduledTask } from './scheduled-task';

/**
 * Runs work after a delay, so sync and reminders can be driven by a fake in tests.
 */
export abstract class TaskScheduler {
  /**
   * @param delay Milliseconds to wait.
   * @param task The work.
   * @returns Returns a function that cancels it.
   */
  public abstract after(delay: number, task: ScheduledTask): CancelTask;
}
