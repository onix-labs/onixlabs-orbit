import type { CancelTask } from './cancel-task';
import type { ScheduledTask } from './scheduled-task';
import { TaskScheduler } from './task-scheduler';

/**
 * {@link TaskScheduler} on Node's timers. Timers are unreferenced, so a pending sync never keeps
 * the app from quitting.
 */
export class TimerTaskScheduler extends TaskScheduler {
  public after(delay: number, task: ScheduledTask): CancelTask {
    const timer: NodeJS.Timeout = setTimeout(task, Math.max(0, delay));
    timer.unref();
    return (): void => {
      clearTimeout(timer);
    };
  }
}
