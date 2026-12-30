import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';
import { TabMenuCommand } from './tab-menu-command';
import type { MoveTarget } from '../window/move-target';

/**
 * The menu for a right-click on a tab. Closing and moving are not offered while the window's tabs
 * are locked.
 * @param tab The tab.
 * @param state The window's tabs.
 * @param platform The platform, for the shortcuts.
 * @returns Returns the menu's lines.
 */
export function buildTabMenu(
  tab: TabState,
  state: BrowserState,
  platform: string,
  moveTargets: ReadonlyArray<MoveTarget> = [],
): ReadonlyArray<MenuEntry> {
  const isLocked: boolean = state.lock.lockTabs;
  const hasOthers: boolean = state.tabs.some((other: TabState): boolean => other.id !== tab.id && !other.isPinned);
  const index: number = state.tabs.findIndex((other: TabState): boolean => other.id === tab.id);
  const hasRight: boolean = state.tabs.slice(index + 1).some((other: TabState): boolean => !other.isPinned);
  const menu: MenuEntries = new MenuEntries()
    .item(TabMenuCommand.Reload, 'Reload', {
      icon: 'refresh',
      shortcut: formatShortcut('CmdOrCtrl+R', platform),
      disabled: tab.internalPage !== undefined,
    })
    .item(TabMenuCommand.Duplicate, 'Duplicate', { icon: 'copy' })
    // A window's only tab has nowhere to move from: the window would be left with a new tab page.
    .item(TabMenuCommand.MoveToNewWindow, 'Move Tab to New Window', {
      icon: 'app-window',
      disabled: isLocked || state.tabs.length < 2,
    });
  // Into another window, page and all: "Move Tab to “Inbox”", named by the tab it shows.
  for (const target of moveTargets.slice(0, 10)) {
    menu.item(`move-to-window:${String(target.windowId)}`, `Move Tab to “${target.title.slice(0, 40)}”`, {
      icon: 'arrow-square-out',
      disabled: isLocked,
    });
  }
  menu
    .item(tab.isPinned ? TabMenuCommand.Unpin : TabMenuCommand.Pin, tab.isPinned ? 'Unpin' : 'Pin', { icon: 'pin' })
    .item(TabMenuCommand.Dock, 'Dock App', {
      icon: 'layout-sidebar',
      disabled: tab.internalPage !== undefined || tab.error !== undefined || !/^https?:\/\//.test(tab.url),
    })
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
    .item(TabMenuCommand.CloseToRight, 'Close Tabs to the Right', { disabled: isLocked || !hasRight })
    .separator()
    .item(TabMenuCommand.ReopenClosed, 'Reopen Closed Tab', {
      icon: 'arrow-back-up',
      disabled: !state.canReopenClosedTab,
      shortcut: formatShortcut('CmdOrCtrl+Shift+T', platform),
    });
  return menu.build();
}
