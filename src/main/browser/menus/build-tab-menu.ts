import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';
import { TabMenuCommand } from './tab-menu-command';

/**
 * The menu for a right-click on a tab. Closing is not offered while the window's tabs are locked.
 * @param tab The tab.
 * @param state The window's tabs.
 * @param platform The platform, for the shortcuts.
 * @returns Returns the menu's lines.
 */
export function buildTabMenu(tab: TabState, state: BrowserState, platform: string): ReadonlyArray<MenuEntry> {
  const isLocked: boolean = state.lock.lockTabs;
  const hasOthers: boolean = state.tabs.some((other: TabState): boolean => other.id !== tab.id && !other.isPinned);
  const menu: MenuEntries = new MenuEntries()
    .item(TabMenuCommand.Reload, 'Reload', {
      icon: 'refresh',
      shortcut: formatShortcut('CmdOrCtrl+R', platform),
      disabled: tab.internalPage !== undefined,
    })
    .item(TabMenuCommand.Duplicate, 'Duplicate', { icon: 'copy' })
    .item(tab.isPinned ? TabMenuCommand.Unpin : TabMenuCommand.Pin, tab.isPinned ? 'Unpin' : 'Pin', { icon: 'pin' })
    .item(tab.isMuted ? TabMenuCommand.Unmute : TabMenuCommand.Mute, tab.isMuted ? 'Unmute Site' : 'Mute Site', {
      icon: tab.isMuted ? 'volume' : 'volume-off',
    })
    .item(TabMenuCommand.Bookmark, 'Bookmark Page', {
      icon: 'star',
      disabled: tab.internalPage !== undefined || tab.error !== undefined,
    })
    .separator()
    .item(TabMenuCommand.Close, 'Close Tab', {
      icon: 'x',
      disabled: isLocked,
      shortcut: formatShortcut('CmdOrCtrl+W', platform),
    })
    .item(TabMenuCommand.CloseOthers, 'Close Other Tabs', { disabled: isLocked || !hasOthers })
    .separator()
    .item(TabMenuCommand.ReopenClosed, 'Reopen Closed Tab', {
      icon: 'arrow-back-up',
      disabled: !state.canReopenClosedTab,
      shortcut: formatShortcut('CmdOrCtrl+Shift+T', platform),
    });
  return menu.build();
}
