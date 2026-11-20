import type { CancelTimer } from './cancel-timer';

/**
 * The time, and timers. Behind an abstraction so approval time-outs and wake batching are tested
 * without waiting.
 */
export abstract class Clock {
  public abstract now(): Date;

  public abstract schedule(callback: () => void, delayMs: number): CancelTimer;
}
