import type { MenuEntry } from '@shared/popups/menu-entry';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';

import { WindowMenus } from './window-menus';

/**
 * Lends the browser's window pop-ups to the dock, which starts after the browser. Until the browser
 * provides them, a menu shows nothing.
 */
export class WindowMenusSlot extends WindowMenus {
  private menus: WindowMenus | undefined = undefined;

  public provide(menus: WindowMenus): void {
    if (this.menus !== undefined) {
      throw new Error('The window menus were already provided.');
    }
    this.menus = menus;
  }

  public async showAtPointer(
    windowContentsId: number,
    label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined> {
    return this.menus?.showAtPointer(windowContentsId, label, entries);
  }

  public async showFrom(windowContentsId: number, request: WindowMenuRequest): Promise<string | undefined> {
    return this.menus?.showFrom(windowContentsId, request);
  }
}
