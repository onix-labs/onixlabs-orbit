/**
 * The document a tab's page is on its way to, until it arrives or fails, so a sign-in it asks for on
 * the way is put down to where it is going. Only that document arriving or failing ends the wait:
 * a page the tab was opening before (the home page, still loading at start-up) can arrive or fail
 * after the user has gone somewhere else, and must not make the page the user is going to look as
 * if it were on that one.
 */
export class ArrivingPage {
  private arriving: string | undefined = undefined;

  /** Where the page is going, if it is going anywhere. */
  public get url(): string | undefined {
    return this.arriving;
  }

  /**
   * Notes that the page set off for a new document (or was sent on by a redirect).
   * @param url Where it is going.
   */
  public setOff(url: string): void {
    this.arriving = url;
  }

  /**
   * Notes that a document arrived in the page, or failed to.
   * @param url The document that arrived or failed.
   */
  public settled(url: string): void {
    if (url === this.arriving) {
      this.arriving = undefined;
    }
  }
}
