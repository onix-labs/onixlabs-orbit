import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommand } from '@shared/browser/tab-command';

import { DockedAppPages } from '../browser/window/docked-app-pages';
import type { DockManager } from './dock-manager';

/**
 * {@link DockedAppPages} over the dock: the app each window shows, and its page commands.
 */
export class DockManagerPages extends DockedAppPages {
  public constructor(private readonly dock: () => DockManager | undefined) {
    super();
  }

  public shownIn(windowContentsId: number): PageBounds | undefined {
    return this.dock()?.shownIn(windowContentsId);
  }

  public run(windowContentsId: number, command: TabCommand): number | undefined {
    return this.dock()?.runPageCommand(windowContentsId, command);
  }
}
