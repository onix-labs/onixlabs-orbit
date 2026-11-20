import type { DockState } from '@shared/dock/dock-state';

import type { AppLogger } from '../logging/app-logger';
import type { AppBadge } from './app-badge';
import type { CookieStore } from './cookie-store';
import type { DesktopNotifier } from './desktop-notifier';
import type { DockAppIdSource } from './dock-app-id-source';
import type { DockAppStore } from './dock-app-store';
import type { DockRuntime } from './dock-runtime';
import type { DockWindowHost } from './dock-window-host';
import type { LinkOpener } from './link-opener';

/**
 * What the {@link DockManager} works with.
 */
export interface DockServices {
  readonly store: DockAppStore;
  readonly runtime: DockRuntime;
  readonly ids: DockAppIdSource;
  readonly notifier: DesktopNotifier;
  readonly badge: AppBadge;
  readonly windows: DockWindowHost;
  readonly links: LinkOpener;
  /** The browser's session, to copy sign-in from, once the browser has registered it. */
  readonly browserCookies: () => CookieStore | undefined;
  readonly logger: AppLogger;
  /** Called with the dock each time it changes, to tell every window. */
  readonly onChanged: (state: DockState) => void;
}
