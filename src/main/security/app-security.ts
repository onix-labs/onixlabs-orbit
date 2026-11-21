import { app, type Session, type WebContents } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import { isAllowedFrameAddress } from './is-allowed-frame-address';

/**
 * The security baseline for Orbit's own windows: refuse every permission, and keep every window on
 * Orbit's own pages. Web pages run in their own sessions with their own rules.
 */
export class AppSecurity {
  private appSession: Session | undefined = undefined;

  public constructor(
    private readonly trustedOrigins: ReadonlyArray<string>,
    private readonly logger: AppLogger,
  ) {}

  public install(session: Session): void {
    this.appSession = session;
    session.setPermissionRequestHandler(
      (_contents: WebContents, permission: string, callback: (granted: boolean) => void): void => {
        this.logger.warn('security', `Refused the ${permission} permission for an app window.`);
        callback(false);
      },
    );
    session.setPermissionCheckHandler((): boolean => false);
    app.on('web-contents-created', (_event: Electron.Event, contents: WebContents): void => {
      this.guard(contents);
    });
  }

  private guard(contents: WebContents): void {
    contents.on('will-attach-webview', (event: Electron.Event): void => {
      event.preventDefault();
    });
    // Only Orbit's own pages are held to Orbit's origins. A web page Electron makes as a window
    // (a sign-in pop-up a page opened) lives in a browser session, with the browser's own rules.
    if (contents.getType() !== 'window' || contents.session !== this.appSession) {
      return;
    }
    contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      if (!this.isTrusted(event.url)) {
        this.logger.warn('security', `Stopped an app window navigating to ${event.url}.`);
        event.preventDefault();
      }
    });
    // The content policy already forbids frames from loading pages; this refuses it a second time.
    contents.on(
      'will-frame-navigate',
      (event: Electron.Event<Electron.WebContentsWillFrameNavigateEventParams>): void => {
        if (!event.isMainFrame && !isAllowedFrameAddress(event.url, this.trustedOrigins)) {
          this.logger.warn('security', `Stopped a frame in an app window navigating to ${event.url}.`);
          event.preventDefault();
        }
      },
    );
    contents.setWindowOpenHandler((): Electron.WindowOpenHandlerResponse => ({ action: 'deny' }));
  }

  private isTrusted(url: string): boolean {
    try {
      const parsed: URL = new URL(url);
      return this.trustedOrigins.includes(`${parsed.protocol}//${parsed.host}`);
    } catch {
      return false;
    }
  }
}
