import type { DockAppId } from './dock-app-id';
import type { DockIconSource } from './dock-icon-source';
import type { DockUnreadSource } from './dock-unread-source';
import type { DockUserAgent } from './dock-user-agent';

/**
 * A change to a docked app's settings. Fields left out stay as they are; the app keeps its sign-in.
 */
export interface UpdateDockAppRequest {
  readonly appId: DockAppId;
  readonly name?: string | undefined;
  readonly homeUrl?: string | undefined;
  readonly isMuted?: boolean | undefined;
  readonly userAgent?: DockUserAgent | undefined;
  /** Which of the page's signals the app's unread count follows from now on. */
  readonly unreadSource?: DockUnreadSource | undefined;
  /**
   * Where the app's icon comes from from now on. The site's icon (app icon or favicon) is fetched
   * again from the app's page; a chosen one comes with {@link chosenIconUrl}.
   */
  readonly iconSource?: DockIconSource | undefined;
  /** The picture the user chose, sent with `iconSource` set to `chosen`, and only then. */
  readonly chosenIconUrl?: string | undefined;
}
