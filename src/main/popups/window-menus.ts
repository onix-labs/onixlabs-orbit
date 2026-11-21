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
}
