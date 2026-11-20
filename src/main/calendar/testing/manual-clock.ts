import { Clock } from '../support/clock';

/**
 * A {@link Clock} the test moves by hand.
 */
export class ManualClock extends Clock {
  public constructor(public time: number) {
    super();
  }

  public now(): number {
    return this.time;
  }
}
