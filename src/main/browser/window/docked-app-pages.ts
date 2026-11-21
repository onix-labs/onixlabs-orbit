import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommand } from '@shared/browser/tab-command';

/**
 * The docked apps a browser window shows in place of its tabs. While a window shows an app, the
 * page commands (zoom, reload, back and forward) are the app's, not the hidden tab's.
 */
export abstract class DockedAppPages {
  /**
   * Where the app a window shows is drawn.
   * @param windowContentsId The window's own page.
   * @returns Returns its bounds, or `undefined` when the window shows no app.
   */
  public abstract shownIn(windowContentsId: number): PageBounds | undefined;

  /**
   * Runs a page command on the app a window shows.
   * @param windowContentsId The window's own page.
   * @param command The command.
   * @returns Returns the app's zoom afterwards, or `undefined` when the window shows no app.
   */
  public abstract run(windowContentsId: number, command: TabCommand): number | undefined;
}
