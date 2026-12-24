/**
 * Holds a press of Back or Forward while a page is being handed over to the tab, and takes it once
 * the page is there. Chromium asks the page on screen before it leaves it; one replaced in that
 * moment never answers, and the step hangs for good, with the tab still loading. A restored tab
 * shows it best: its Back works before its page has arrived.
 */
export class HistoryStep {
  private held: (() => void) | undefined = undefined;

  /**
   * @param later Runs something once the event being handled is over: Chromium is still busy with
   * the page when it says it arrived.
   */
  public constructor(private readonly later: (task: () => void) => void) {}

  /**
   * Takes a step, now or once the page has arrived. The last of several held is the one taken.
   * @param isHandingOver Whether a page has answered, and is on its way into the tab.
   * @param step Takes it.
   */
  public take(isHandingOver: boolean, step: () => void): void {
    if (isHandingOver) {
      this.held = step;
      return;
    }
    this.held = undefined;
    step();
  }

  /** The page set off somewhere newer, or was stopped: a held step is no longer wanted. */
  public forget(): void {
    this.held = undefined;
  }

  /** The page arrived, or turned out not to be coming. */
  public settled(): void {
    if (this.held === undefined) {
      return;
    }
    this.later((): void => {
      const step: (() => void) | undefined = this.held;
      this.held = undefined;
      step?.();
    });
  }
}
