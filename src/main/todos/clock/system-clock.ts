import type { CancelTimer } from './cancel-timer';
import { Clock } from './clock';

/**
 * The computer's own clock and Node's timers. Timers are unreferenced, so a pending reminder
 * check never keeps the app from quitting.
 */
export class SystemClock extends Clock {
  public now(): Date {
    return new Date();
  }

  public setTimer(delay: number, callback: () => void): CancelTimer {
    const timer: NodeJS.Timeout = setTimeout(callback, delay);
    timer.unref();
    return (): void => {
      clearTimeout(timer);
    };
  }
}
