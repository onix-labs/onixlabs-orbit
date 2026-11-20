import { Clock } from './clock';

/**
 * The computer's clock.
 */
export class SystemClock extends Clock {
  public now(): number {
    return Date.now();
  }
}
