import { PageView } from '../browser/page-view';

/**
 * A docked app's page. Unlike a tab's, it keeps running while no window shows it, and moves to
 * whichever window shows it next.
 */
export abstract class DockPage extends PageView {
  /**
   * Moves the page, hidden, into a window.
   * @param windowId The window's id (its own page's `WebContents` id), or `undefined` for none.
   */
  public abstract moveTo(windowId: number | undefined): void;

  /**
   * Tells the page the user clicked one of its notifications, so the site can react as it would in
   * a browser.
   * @param notificationId The page's own id for the notification.
   */
  public abstract clickNotification(notificationId: string): void;

  /**
   * Reads the icon and manifest links in the page, for a sharper icon than its favicon. Only reads,
   * in a world apart from the page's scripts.
   * @returns Returns the page's answer, unchecked (see `parsePageIcons`), or `undefined` when the
   * page could not answer in time.
   */
  public abstract readIconLinks(): Promise<unknown>;
}
