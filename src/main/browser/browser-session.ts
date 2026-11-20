import { session as sessions, type Session, type WebContents } from 'electron';

import type { AppLogger } from '../logging/app-logger';

// Permissions a page gets without asking. Everything else is refused until the permission prompts
// of feature 3.5 exist.
const grantedPermissions: ReadonlySet<string> = new Set<string>(['fullscreen', 'clipboard-sanitized-write']);

/**
 * The session every browser tab shares: its own cookies and storage, kept apart from Orbit's own
 * pages, with Orbit's honest User-Agent.
 */
export class BrowserSession {
  public readonly session: Session;

  public constructor(userAgent: string, logger: AppLogger) {
    this.session = sessions.fromPartition('persist:browser');
    this.session.setUserAgent(userAgent);
    this.session.setPermissionRequestHandler(
      (contents: WebContents, permission: string, callback: (granted: boolean) => void): void => {
        const granted: boolean = grantedPermissions.has(permission);
        if (!granted) {
          logger.info('browser', `Refused ${permission} for ${contents.getURL()}.`);
        }
        callback(granted);
      },
    );
    this.session.setPermissionCheckHandler((_contents: WebContents | null, permission: string): boolean =>
      grantedPermissions.has(permission),
    );
  }
}
