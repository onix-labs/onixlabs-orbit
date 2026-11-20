import type { MenuEntry } from '@shared/popups/menu-entry';

import type { PageContextMenuRequest } from '../page-context-menu-request';
import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';
import { PageMenuCommand } from './page-menu-command';

const longestQuote: number = 24;

/**
 * The menu for a right-click on a page: what can be done with the link, image or text under the
 * pointer, then going back, forward and reloading. Inspect is only offered while Orbit is not
 * packaged, so a released app never hands a page's internals to whoever is at the keyboard.
 * @param request What was under the pointer.
 * @param isPackaged Whether Orbit is a released build.
 * @param platform The platform, for the shortcuts.
 * @returns Returns the menu's lines.
 */
export function buildPageMenu(
  request: PageContextMenuRequest,
  isPackaged: boolean,
  platform: string,
): ReadonlyArray<MenuEntry> {
  const menu: MenuEntries = new MenuEntries();
  if (request.linkUrl !== '') {
    menu
      .item(PageMenuCommand.OpenLinkInNewTab, 'Open Link in New Tab', { icon: 'external-link' })
      .item(PageMenuCommand.OpenLinkInNewWindow, 'Open Link in New Window', { icon: 'app-window' })
      .item(PageMenuCommand.CopyLink, 'Copy Link Address', { icon: 'link' })
      .separator();
  }
  if (request.imageUrl !== '') {
    menu
      .item(PageMenuCommand.SaveImage, 'Save Image As…', { icon: 'download' })
      .item(PageMenuCommand.CopyImageAddress, 'Copy Image Address', { icon: 'photo' })
      .separator();
  }
  const selection: string = request.selectionText.trim().replace(/\s+/g, ' ');
  if (selection !== '' || request.isEditable) {
    menu.item(PageMenuCommand.Copy, 'Copy', {
      icon: 'copy',
      disabled: !request.canCopy && selection === '',
      shortcut: formatShortcut('CmdOrCtrl+C', platform),
    });
  }
  if (request.isEditable) {
    menu.item(PageMenuCommand.Paste, 'Paste', {
      icon: 'clipboard',
      disabled: !request.canPaste,
      shortcut: formatShortcut('CmdOrCtrl+V', platform),
    });
  }
  if (selection !== '') {
    const quote: string = selection.length > longestQuote ? `${selection.slice(0, longestQuote)}…` : selection;
    menu.item(PageMenuCommand.SearchSelection, `Search the Web for “${quote}”`, { icon: 'search' });
  }
  menu
    .separator()
    .item(PageMenuCommand.Back, 'Back', {
      icon: 'arrow-left',
      disabled: !request.canGoBack,
      shortcut: formatShortcut('CmdOrCtrl+[', platform),
    })
    .item(PageMenuCommand.Forward, 'Forward', {
      icon: 'arrow-right',
      disabled: !request.canGoForward,
      shortcut: formatShortcut('CmdOrCtrl+]', platform),
    })
    .item(PageMenuCommand.Reload, 'Reload', { icon: 'refresh', shortcut: formatShortcut('CmdOrCtrl+R', platform) });
  if (!isPackaged) {
    menu.separator().item(PageMenuCommand.Inspect, 'Inspect', { icon: 'code' });
  }
  return menu.build();
}
