import type { CancelTimer } from '../clock/cancel-timer';
import { Clock } from '../clock/clock';
import type { FakeTimer } from './fake-timer';

/**
 * A clock tests move by hand. Timers run when `advance` passes them.
 */
export class FakeClock extends Clock {
  private timers: Array<FakeTimer> = [];

  public constructor(private current: Date) {
    super();
  }

  public now(): Date {
    return new Date(this.current.getTime());
  }

  public setTimer(delay: number, callback: () => void): CancelTimer {
    const timer: FakeTimer = { at: this.current.getTime() + delay, callback };
    this.timers.push(timer);
    return (): void => {
      this.timers = this.timers.filter((candidate: FakeTimer): boolean => candidate !== timer);
    };
  }

  /** Moves time on, running every timer that falls due, in order. */
  public advance(milliseconds: number): void {
    const end: number = this.current.getTime() + milliseconds;
    for (;;) {
      const next: FakeTimer | undefined = [...this.timers].sort((a: FakeTimer, b: FakeTimer): number => a.at - b.at)[0];
      if (next === undefined || next.at > end) {
        break;
      }
      this.timers = this.timers.filter((candidate: FakeTimer): boolean => candidate !== next);
      this.current = new Date(next.at);
      next.callback();
    }
    this.current = new Date(end);
  }

  public get pendingTimers(): number {
    return this.timers.length;
  }
}
