import { PageView } from '../browser/page-view';

/**
 * A docked app's page. Unlike a tab's, it keeps running while no window shows it, and moves to
 * whichever window shows it next.
 */
export abstract class DockPage extends PageView {
  /** The page's `WebContents` id, so messages from its preload can be matched to it. */
  public abstract readonly contentsId: number;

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
}
