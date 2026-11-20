import type { DockUserAgent } from './dock-user-agent';

/**
 * A request to dock a site as an app.
 */
export interface AddDockAppRequest {
  readonly name: string;
  readonly homeUrl: string;
  /** An icon to start with, such as the tab's; otherwise the site's own is used once it loads. */
  readonly iconUrl?: string | undefined;
  /** Starts the app signed in as the browser is, by copying the browser's cookies (docking a tab). */
  readonly copyBrowserSignIn: boolean;
  readonly userAgent?: DockUserAgent | undefined;
}
