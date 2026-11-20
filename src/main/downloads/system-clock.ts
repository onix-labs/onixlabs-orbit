import { Clock } from './clock';

/**
 * {@link Clock} over the system time.
 */
export class SystemClock extends Clock {
  public now(): number {
    return Date.now();
  }
}
