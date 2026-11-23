/**
 * How long a key or pointer press lets a link to another app follow, as Chromium's own "transient
 * user activation" lasts.
 */
const activationMs: number = 5000;

/**
 * When the user last pressed a key or the pointer in each page, as the page preload reports. A link
 * to another app uses up the press it follows from, so one click opens at most one app, and a page
 * firing links in a loop gets nowhere.
 */
export class UserActivations {
  private readonly lastPressed: Map<number, number> = new Map<number, number>();

  public constructor(private readonly now: () => number = Date.now) {}

  /** The user pressed a key or the pointer in a page. */
  public record(contentsId: number): void {
    this.lastPressed.set(contentsId, this.now());
  }

  /**
   * Whether the user pressed a key or the pointer in a page just now, leaving the press for what
   * follows (a pop-up a click opens doesn't use it up).
   * @param contentsId The page.
   */
  public wasRecent(contentsId: number): boolean {
    const pressed: number | undefined = this.lastPressed.get(contentsId);
    return pressed !== undefined && this.now() - pressed <= activationMs;
  }

  /**
   * Uses up a page's latest press, if it was recent.
   * @param contentsId The page.
   * @returns Returns whether there was one.
   */
  public consume(contentsId: number): boolean {
    const pressed: number | undefined = this.lastPressed.get(contentsId);
    this.lastPressed.delete(contentsId);
    return pressed !== undefined && this.now() - pressed <= activationMs;
  }
}
