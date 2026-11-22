/** How long after Orbit started a navigation it is still the one the page held up. */
const recentMs: number = 3000;
/** How long after the user chose Leave the page is let go without asking again. */
const leaveMs: number = 10_000;

/**
 * "Leave this page?" for one page. Chromium asks synchronously whether a page that says it has
 * unsaved changes may be left, but Orbit asks the user in a pop-up, which takes time. So the page is
 * kept at first; when the user chooses Leave, what was held up (closing the tab, a reload, going to
 * an address) is done again, and this time let through. A navigation the page started itself can't
 * be done again from outside: it is let through when the user tries it again.
 */
export class PageUnloadGuard {
  private allowedUntil: number = 0;
  private isAsking: boolean = false;
  private lastStarted: { readonly redo: () => void; readonly at: number } | undefined = undefined;

  /**
   * @param ask Asks the user; resolves `true` to leave.
   * @param now The clock.
   */
  public constructor(
    private readonly ask: () => Promise<boolean>,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * Notes a navigation Orbit started (a reload, an address, back or forward), so it can be done
   * again if the page holds it up and the user chooses Leave.
   * @param redo Starts it again.
   */
  public started(redo: () => void): void {
    this.lastStarted = { redo, at: this.now() };
  }

  /**
   * The page asked to be kept. Answers at once whether it is let go; when it isn't, asks the user.
   * @param redo What to do again once the user chooses Leave, if Orbit knows; else the last
   * navigation Orbit started, if it was just now.
   * @param stayed Called when the user chooses to stay.
   * @returns Returns `true` to let the page go now.
   */
  public blocked(redo?: () => void, stayed?: () => void): boolean {
    if (this.now() < this.allowedUntil) {
      this.allowedUntil = 0;
      return true;
    }
    if (this.isAsking) {
      return false;
    }
    this.isAsking = true;
    const recent: (() => void) | undefined =
      this.lastStarted !== undefined && this.now() - this.lastStarted.at <= recentMs
        ? this.lastStarted.redo
        : undefined;
    const again: (() => void) | undefined = redo ?? recent;
    void this.ask()
      .catch((): boolean => false)
      .then((leave: boolean): void => {
        this.isAsking = false;
        if (!leave) {
          stayed?.();
          return;
        }
        this.allowedUntil = this.now() + leaveMs;
        again?.();
      });
    return false;
  }
}
