/**
 * The time, so speeds and throttling can be tested without waiting.
 */
export abstract class Clock {
  /** Milliseconds since the epoch. */
  public abstract now(): number;
}
