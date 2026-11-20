/**
 * Tells the time, so tests can choose it.
 */
export abstract class Clock {
  public abstract now(): Date;
}
