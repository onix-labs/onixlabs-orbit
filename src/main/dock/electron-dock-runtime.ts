import type { DockUserAgent } from '@shared/dock/dock-user-agent';

import type { AppLinkHandler } from '../browser/app-links/app-link-handler';
import type { SignInWindowOpener } from '../browser/sign-in-window-opener';
import type { UserAgentParts } from '../browser/user-agent-parts';
import type { AppLogger } from '../logging/app-logger';
import { WebSessionKind } from '../web/web-session-kind';
import type { WebSessions } from '../web/web-sessions';
import type { DockPage } from './dock-page';
import { DockRuntime } from './dock-runtime';
import type { DockSession } from './dock-session';
import { ElectronDockPage } from './electron-dock-page';
import { ElectronDockSession } from './electron-dock-session';

/**
 * {@link DockRuntime} over Electron. Every app's session is registered with the web sessions, so
 * downloads and the browser's permission prompts reach it.
 */
export class ElectronDockRuntime extends DockRuntime {
  public constructor(
    private readonly identity: UserAgentParts,
    private readonly preloadPath: string,
    private readonly signInWindows: SignInWindowOpener,
    private readonly appLinks: AppLinkHandler,
    private readonly webSessions: WebSessions,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public createSession(partition: string, label: string, userAgent: DockUserAgent): DockSession {
    const session: ElectronDockSession = new ElectronDockSession(partition, userAgent, this.identity, this.logger);
    this.webSessions.register({ session: session.session, kind: WebSessionKind.DockApp, label });
    return session;
  }

  public releaseSession(session: DockSession): void {
    if (session instanceof ElectronDockSession) {
      this.webSessions.unregister(session.session);
    }
  }

  public createPage(session: DockSession): DockPage {
    if (!(session instanceof ElectronDockSession)) {
      throw new Error('A docked page needs an Electron session.');
    }
    const page: ElectronDockPage = new ElectronDockPage(
      session.session,
      session.userAgent,
      this.signInWindows,
      this.appLinks,
      this.preloadPath,
      this.logger,
    );
    session.attach(page.contentsId);
    return page;
  }
}
