import type { CancelTimer } from './cancel-timer';

/**
 * The time, and timers. Behind an abstraction so approval time-outs and wake batching are tested
 * without waiting.
 */
export abstract class Clock {
  public abstract now(): Date;

  /** The user's IANA time zone, such as `Europe/London`, so the agents know the local date. */
  public abstract timeZone(): string;

  public abstract schedule(callback: () => void, delayMs: number): CancelTimer;
}
