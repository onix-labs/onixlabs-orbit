import type { CancelTimer } from './cancel-timer';

/**
 * The time, and timers, behind an abstraction so reminders and syncs are tested without waiting.
 */
export abstract class Clock {
  public abstract now(): Date;

  /**
   * Runs a callback once, later.
   * @param delay How long to wait, in milliseconds.
   * @param callback What to run.
   * @returns Returns a function that cancels the timer.
   */
  public abstract setTimer(delay: number, callback: () => void): CancelTimer;
}
