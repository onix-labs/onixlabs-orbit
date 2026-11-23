import type { AppLinkAnswer } from './app-link-answer';

/**
 * Where a page's links to other apps are asked about and carried out: the window that shows it.
 */
export abstract class AppLinkPrompter {
  /**
   * Whether the page is the one in front of the user: the tab (or docked app) showing in the focused
   * window. A page in the background never opens another app.
   * @param contentsId The page.
   */
  public abstract isInFront(contentsId: number): boolean;

  /**
   * Asks over the page whether a link may open in another app.
   * @param contentsId The page.
   * @param site The site asking, as the user is told it.
   * @param appName The app the system would open it in.
   * @param url The link, shown as plain text.
   * @returns Returns the answer, or `undefined` when the prompt was dismissed or couldn't be shown.
   */
  public abstract ask(
    contentsId: number,
    site: string,
    appName: string,
    url: string,
  ): Promise<AppLinkAnswer | undefined>;

  /**
   * Starts a new message in Orbit's mail, in the page's window, filled from a `mailto:` link.
   * @param contentsId The page.
   * @param mailto The link.
   */
  public abstract compose(contentsId: number, mailto: string): void;
}
