import { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { MenuEntries } from '../browser/menus/menu-entries';

/**
 * The menu for a right-click on a docked app in the side strip, from Neo's: reload it, go back to
 * its home page, open the page it shows in a browser tab, or remove it from the dock.
 * @param app The app.
 * @returns Returns the menu's lines.
 */
export function buildDockAppMenu(app: DockAppState): ReadonlyArray<MenuEntry> {
  return new MenuEntries()
    .item(DockAppMenuCommand.Reload, 'Reload', { icon: 'refresh' })
    .item(DockAppMenuCommand.Home, 'Go to Home Page', { icon: 'house', disabled: app.url === app.homeUrl })
    .separator()
    .item(DockAppMenuCommand.OpenInBrowser, 'Open in Browser Tab', { icon: 'browser' })
    .separator()
    .item(DockAppMenuCommand.Remove, 'Remove from Dock…', { icon: 'trash', destructive: true })
    .build();
}
