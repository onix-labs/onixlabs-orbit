import type { MenuEntry } from '@shared/popups/menu-entry';

import { WindowMenus } from '../popups/window-menus';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';
import type { BrowserWindows } from './browser-windows';

/**
 * {@link WindowMenus} in the browser windows' own pop-ups, which the browser makes for every Orbit
 * window the first time it is asked for one.
 */
export class BrowserWindowMenus extends WindowMenus {
  public constructor(private readonly windows: BrowserWindows) {
    super();
  }

  public async showAtPointer(
    windowContentsId: number,
    label: string,
    entries: ReadonlyArray<MenuEntry>,
  ): Promise<string | undefined> {
    return this.windows.forSender(windowContentsId).popups.showMenuAtPointer(label, entries);
  }

  public async showFrom(windowContentsId: number, request: WindowMenuRequest): Promise<string | undefined> {
    return this.windows
      .forSender(windowContentsId)
      .popups.showMenu(request.anchor, request.placement, request.label, request.entries);
  }
}
