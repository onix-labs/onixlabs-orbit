import type { BrowserWindow, Session } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import type { PageDelegates } from './page-delegates';
import { ElectronPageView } from './electron-page-view';
import type { UserAgentPolicy } from './identity/user-agent-policy';
import type { PageView } from './page-view';
import { PageViewFactory } from './page-view-factory';
import type { SignInWindowOpener } from './sign-in-window-opener';

/**
 * Creates one window's pages, in that window's browser session.
 */
export class ElectronPageViewFactory extends PageViewFactory {
  public constructor(
    private readonly window: BrowserWindow,
    private readonly session: Session,
    private readonly userAgents: UserAgentPolicy,
    private readonly signInWindows: SignInWindowOpener,
    private readonly delegates: PageDelegates,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public adopt(view: PageView): void {
    if (view instanceof ElectronPageView) {
      view.moveTo(this.window);
    }
  }

  public release(view: PageView): void {
    if (view instanceof ElectronPageView) {
      view.moveTo(undefined);
    }
  }

  public create(): PageView {
    return new ElectronPageView(
      this.window,
      this.session,
      this.userAgents,
      this.signInWindows,
      this.delegates,
      this.logger,
    );
  }
}
