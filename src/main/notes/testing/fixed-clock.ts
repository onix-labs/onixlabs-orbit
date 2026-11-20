import { Clock } from '../clock';

/**
 * A clock for tests that only moves when told to.
 */
export class FixedClock extends Clock {
  private time: number;

  public constructor(start: string = '2026-11-20T09:00:00.000Z') {
    super();
    this.time = Date.parse(start);
  }

  public now(): Date {
    return new Date(this.time);
  }

  public advance(milliseconds: number): void {
    this.time += milliseconds;
  }
}
