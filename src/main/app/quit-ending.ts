/**
 * The very last step of quitting, once everything is saved and closed. Orbit just quits, unless a
 * part asked for something else, such as swapping in an update.
 */
export class QuitEnding {
  private last: () => void;

  /** @param quit Quits, as Orbit usually does. */
  public constructor(quit: () => void) {
    this.last = quit;
  }

  public use(last: () => void): void {
    this.last = last;
  }

  public finish(): void {
    this.last();
  }
}
