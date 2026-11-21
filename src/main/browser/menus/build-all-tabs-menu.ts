import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { allTabsCloseId } from './all-tabs-close-id';
import { allTabsShowId } from './all-tabs-show-id';
import { MenuEntries } from './menu-entries';

// The pop-up takes 200 lines; a window with more lists its first ones.
const longestList: number = 190;

/**
 * The list of the window's tabs, from the chevron at the end of the tab strip, as Neo's tab menu:
 * each tab's favicon and title, the one showing ticked; choosing one shows it, and its second
 * button closes it (not for pinned tabs, nor while the tabs are locked, as in the strip).
 * @param state The window's tabs.
 * @returns Returns the menu's lines.
 */
export function buildAllTabsMenu(state: BrowserState): ReadonlyArray<MenuEntry> {
  const menu: MenuEntries = new MenuEntries();
  for (const tab of state.tabs.slice(0, longestList)) {
    const canClose: boolean = !tab.isPinned && !state.lock.lockTabs;
    menu.item(allTabsShowId(tab.id), tab.title, {
      icon: iconOf(tab),
      imageUrl: tab.faviconUrl,
      checked: tab.id === state.activeTabId,
      action: canClose ? { id: allTabsCloseId(tab.id), label: `Close ${tab.title}`, icon: 'x' } : undefined,
    });
  }
  return menu.build();
}

function iconOf(tab: TabState): string {
  if (tab.isPinned) {
    return 'pin';
  }
  return tab.internalPage === undefined ? 'world' : 'planet';
}
