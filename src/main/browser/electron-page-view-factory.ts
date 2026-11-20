import type { BrowserWindow, Session } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import { ElectronPageView } from './electron-page-view';
import type { PageView } from './page-view';
import { PageViewFactory } from './page-view-factory';

/**
 * Creates one window's pages, in the browser's session.
 */
export class ElectronPageViewFactory extends PageViewFactory {
  public constructor(
    private readonly window: BrowserWindow,
    private readonly session: Session,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public create(): PageView {
    return new ElectronPageView(this.window, this.session, this.logger);
  }
}
