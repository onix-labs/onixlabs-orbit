import type { WindowMenuRequest } from '@shared/popups/window-menu-request';
import type { MenuEntry } from '@shared/popups/menu-entry';

/**
 * Shows a menu at the pointer over one of Orbit's windows, in that window's pop-up, so it opens over
 * a web page too. The browser owns the windows' pop-ups and lends them to the dock.
 */
export abstract class WindowMenus {
  /**
   * @param windowContentsId The window, by its own page's id (a request's sender).
   * @param label The menu's name for screen readers.
   * @param entries Its items.
   * @returns Returns the chosen item's id, or `undefined` when the menu was dismissed.
   */
  public abstract showAtPointer(
    windowContentsId: number,
    label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined>;

  /**
   * Shows a menu from an element of the window's own, over any web page.
   * @param windowContentsId The window, by its own page's id.
   * @param request The menu, and where it opens from.
   * @returns Returns the chosen item's id, or `undefined` when the menu was dismissed.
   */
  public abstract showFrom(windowContentsId: number, request: WindowMenuRequest): Promise<string | undefined>;
}
