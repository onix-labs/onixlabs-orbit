/**
 * Tells the time, so tests can choose it.
 */
export abstract class Clock {
  /** @returns Returns milliseconds since the epoch. */
  public abstract now(): number;
}
