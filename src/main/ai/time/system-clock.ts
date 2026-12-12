import type { CancelTimer } from './cancel-timer';
import { Clock } from './clock';

/**
 * {@link Clock} over the real time and `setTimeout`.
 */
export class SystemClock extends Clock {
  public now(): Date {
    return new Date();
  }

  public timeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  public schedule(callback: () => void, delayMs: number): CancelTimer {
    const timer: ReturnType<typeof setTimeout> = setTimeout(callback, delayMs);
    // A pending approval or wake must never keep the app from quitting.
    timer.unref();
    return (): void => {
      clearTimeout(timer);
    };
  }
}
