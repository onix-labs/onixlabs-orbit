import { app, type Session, type WebContents } from 'electron';

import type { AppLogger } from '../logging/app-logger';

/**
 * The security baseline for Orbit's own windows: refuse every permission, and keep every window on
 * Orbit's own pages. Web pages run in their own sessions with their own rules.
 */
export class AppSecurity {
  public constructor(
    private readonly trustedOrigins: ReadonlyArray<string>,
    private readonly logger: AppLogger,
  ) {}

  public install(session: Session): void {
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
    if (contents.getType() !== 'window') {
      return;
    }
    contents.on('will-navigate', (event: Electron.Event<Electron.WebContentsWillNavigateEventParams>): void => {
      if (!this.isTrusted(event.url)) {
        this.logger.warn('security', `Stopped an app window navigating to ${event.url}.`);
        event.preventDefault();
      }
    });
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
