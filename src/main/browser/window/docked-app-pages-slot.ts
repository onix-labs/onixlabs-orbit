import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommand } from '@shared/browser/tab-command';

import { DockedAppPages } from './docked-app-pages';

/**
 * Lends the dock's pages to the browser's windows. The dock starts after the browser; until it
 * provides them, no window shows an app.
 */
export class DockedAppPagesSlot extends DockedAppPages {
  private pages: DockedAppPages | undefined = undefined;

  public provide(pages: DockedAppPages): void {
    if (this.pages !== undefined) {
      throw new Error('The docked app pages were already provided.');
    }
    this.pages = pages;
  }

  public shownIn(windowContentsId: number): PageBounds | undefined {
    return this.pages?.shownIn(windowContentsId);
  }

  public run(windowContentsId: number, command: TabCommand): number | undefined {
    return this.pages?.run(windowContentsId, command);
  }
}
