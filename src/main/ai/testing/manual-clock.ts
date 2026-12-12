import type { CancelTimer } from '../time/cancel-timer';
import { Clock } from '../time/clock';

interface PendingTimer {
  readonly at: number;
  readonly callback: () => void;
}

/**
 * A {@link Clock} for tests: time moves only when the test calls {@link advance}.
 */
export class ManualClock extends Clock {
  private current: number;
  private zone: string = 'UTC';
  private readonly timers: Set<PendingTimer> = new Set<PendingTimer>();

  public constructor(start: string = '2026-11-20T09:00:00.000Z') {
    super();
    this.current = Date.parse(start);
  }

  public now(): Date {
    return new Date(this.current);
  }

  public timeZone(): string {
    return this.zone;
  }

  public schedule(callback: () => void, delayMs: number): CancelTimer {
    const timer: PendingTimer = { at: this.current + delayMs, callback };
    this.timers.add(timer);
    return (): void => {
      this.timers.delete(timer);
    };
  }

  public get pendingTimers(): number {
    return this.timers.size;
  }

  /**
   * Puts the clock in another time zone, as if the user had travelled.
   * @param timeZone An IANA time zone.
   */
  public moveTo(timeZone: string): void {
    this.zone = timeZone;
  }

  /**
   * Moves time on, firing every timer that falls due, in order.
   * @param ms How far to move.
   */
  public advance(ms: number): void {
    const end: number = this.current + ms;
    for (;;) {
      const next: PendingTimer | undefined = [...this.timers]
        .filter((timer: PendingTimer): boolean => timer.at <= end)
        .sort((a: PendingTimer, b: PendingTimer): number => a.at - b.at)[0];
      if (next === undefined) {
        break;
      }
      this.timers.delete(next);
      this.current = next.at;
      next.callback();
    }
    this.current = end;
  }
}
