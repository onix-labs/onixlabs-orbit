import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import type { TabState } from '@shared/browser/tab-state';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { BrowserMenuCommand } from './browser-menu-command';
import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';
import { profileMenuItem } from './profile-menu-item';

/**
 * The browser's menu: windows, Orbit's own pages, zoom, finding, printing and translating (through
 * the assistant), keeping the page in notes (the whole article, or the link only; a selection is
 * saved from the page's own menu) or to-dos, and the window lock (from Neo: keep on top, pin in
 * place, lock tabs, lock layout).
 * @param state The window's tabs.
 * @param platform The platform, for the shortcuts.
 * @param otherProfiles The profiles besides the window's own, each offered a new window.
 * @returns Returns the menu's lines.
 */
export function buildBrowserMenu(
  state: BrowserState,
  platform: string,
  otherProfiles: ReadonlyArray<BrowserProfile> = [],
): ReadonlyArray<MenuEntry> {
  const active: TabState | undefined = state.tabs.find((tab: TabState): boolean => tab.id === state.activeTabId);
  const isWebPage: boolean = active !== undefined && active.internalPage === undefined && active.error === undefined;
  const zoom: number = Math.round((active?.zoomFactor ?? 1) * 100);
  const entries: MenuEntries = new MenuEntries()
    .item(BrowserMenuCommand.NewTab, 'New Tab', { icon: 'plus', shortcut: formatShortcut('CmdOrCtrl+T', platform) })
    .item(BrowserMenuCommand.NewWindow, 'New Window', {
      icon: 'app-window',
      shortcut: formatShortcut('CmdOrCtrl+N', platform),
    })
    .item(BrowserMenuCommand.NewPrivateWindow, 'New Private Window', {
      icon: 'spy',
      shortcut: formatShortcut('CmdOrCtrl+Shift+N', platform),
    })
    .separator();
  for (const profile of otherProfiles) {
    entries.item(profileMenuItem(profile.id), `New Window in ${profile.name}`, { icon: 'user-circle' });
  }
  return entries
    .separator()
    .item(BrowserMenuCommand.History, 'History', { icon: 'history', shortcut: formatShortcut('CmdOrCtrl+Y', platform) })
    .item(BrowserMenuCommand.Bookmarks, 'Bookmarks', {
      icon: 'bookmarks',
      shortcut: formatShortcut('Alt+CmdOrCtrl+B', platform),
    })
    .item(BrowserMenuCommand.ImportBookmarks, 'Import Bookmarks…', { icon: 'file-import' })
    .item(BrowserMenuCommand.ExportBookmarks, 'Export Bookmarks…', { icon: 'file-export' })
    .item(BrowserMenuCommand.SitePermissions, 'Site Permissions', { icon: 'shield-lock' })
    .separator()
    .heading(`Zoom ${String(zoom)}%`)
    .item(BrowserMenuCommand.ZoomOut, 'Zoom Out', {
      icon: 'zoom-out',
      disabled: !isWebPage,
      shortcut: formatShortcut('CmdOrCtrl+-', platform),
    })
    .item(BrowserMenuCommand.ZoomReset, 'Actual Size', {
      icon: 'zoom-reset',
      disabled: !isWebPage || zoom === 100,
      shortcut: formatShortcut('CmdOrCtrl+0', platform),
    })
    .item(BrowserMenuCommand.ZoomIn, 'Zoom In', {
      icon: 'zoom-in',
      disabled: !isWebPage,
      shortcut: formatShortcut('CmdOrCtrl+Plus', platform),
    })
    .separator()
    .item(BrowserMenuCommand.Find, 'Find in Page…', {
      icon: 'search',
      disabled: !isWebPage,
      shortcut: formatShortcut('CmdOrCtrl+F', platform),
    })
    .item(BrowserMenuCommand.Print, 'Print…', {
      icon: 'printer',
      disabled: !isWebPage,
      shortcut: formatShortcut('CmdOrCtrl+P', platform),
    })
    .item(BrowserMenuCommand.TranslatePage, 'Translate Page…', { icon: 'translate', disabled: !isWebPage })
    .separator()
    .item(BrowserMenuCommand.SavePageToNotes, 'Save Page to Notes', { icon: 'notes', disabled: !isWebPage })
    .item(BrowserMenuCommand.SaveLinkToNotes, 'Save Link Only to Notes', { icon: 'link', disabled: !isWebPage })
    .item(BrowserMenuCommand.AddPageAsTodo, 'Add Page as To-do', { icon: 'list-check', disabled: !isWebPage })
    .separator()
    .item(BrowserMenuCommand.ClearBrowsingData, 'Clear Browsing Data…', { icon: 'trash', disabled: state.isPrivate })
    .separator()
    .heading('Window Lock')
    .item(BrowserMenuCommand.KeepOnTop, 'Keep on Top', { checked: state.lock.keepOnTop })
    .item(BrowserMenuCommand.PinInPlace, 'Pin in Place', { checked: state.lock.pinInPlace })
    .item(BrowserMenuCommand.LockTabs, 'Lock Tabs', { checked: state.lock.lockTabs })
    .item(BrowserMenuCommand.LockLayout, 'Lock Layout', { checked: state.lock.lockLayout })
    .build();
}
