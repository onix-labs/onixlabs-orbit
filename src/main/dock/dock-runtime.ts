import type { DockUserAgent } from '@shared/dock/dock-user-agent';

import type { DockPage } from './dock-page';
import type { DockSession } from './dock-session';

/**
 * Creates docked apps' sessions and pages. An abstraction over Electron, so the dock's logic can be
 * tested without it.
 */
export abstract class DockRuntime {
  /**
   * Opens an app's session.
   * @param partition The session's persistent partition.
   * @param label A name for it, for the parts that list sessions.
   * @param userAgent The browser it claims to be.
   */
  public abstract createSession(partition: string, label: string, userAgent: DockUserAgent): DockSession;

  /** Says an app's session is no longer used (the app was removed), so other parts let go of it. */
  public abstract releaseSession(session: DockSession): void;

  /** Creates an app's page, in no window, in its session. */
  public abstract createPage(session: DockSession): DockPage;
}
