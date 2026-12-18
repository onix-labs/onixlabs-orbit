import type { DockAppId } from './dock-app-id';
import type { DockIconSource } from './dock-icon-source';
import type { DockUnreadSource } from './dock-unread-source';
import type { DockUserAgent } from './dock-user-agent';

/**
 * What a window shows about one docked app: its settings, its unread count and its page.
 */
export interface DockAppState {
  readonly id: DockAppId;
  readonly name: string;
  readonly homeUrl: string;
  /** The app's icon (a `data:` image or an `https:` address), or `undefined` before the site sends one. */
  readonly iconUrl: string | undefined;
  /** Where the icon comes from: the site's app icon, its favicon, or a picture the user chose. */
  readonly iconSource: DockIconSource;
  readonly isMuted: boolean;
  readonly userAgent: DockUserAgent;
  /** Which of the page's signals {@link unreadCount} follows, as the user chose. */
  readonly unreadSource: DockUnreadSource;
  /** Unread items, from the page's title, its app badge or its notifications. */
  readonly unreadCount: number;
  /** Something is unread even when there is no count, as when a site sets a badge without a number. */
  readonly hasUnread: boolean;
  readonly url: string;
  readonly title: string;
  readonly isLoading: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}
