import { MenuCommand } from '@shared/menus/menu-command';

import type { AppMenuExtension } from '../../menus/app-menu-extension';
import { AppMenuExtensions } from '../../menus/app-menu-extensions';
import { AppMenuSection } from '../../menus/app-menu-section';
import { AppCommand } from './app-command';
import type { AppMenuItem } from './app-menu-item';
import { withShortcuts } from './shortcuts';

const separator: AppMenuItem = { isSeparator: true };

function itemsOf(extensions: AppMenuExtensions, section: AppMenuSection): ReadonlyArray<AppMenuItem> {
  return extensions.list(section).map((extension: AppMenuExtension): AppMenuItem => ({
    label: extension.label,
    accelerator: extension.accelerator,
    menuCommand: extension.command,
  }));
}

// A group of added items, set apart from the browser's own by a separator.
function group(items: ReadonlyArray<AppMenuItem>): ReadonlyArray<AppMenuItem> {
  return items.length === 0 ? [] : [separator, ...items];
}

/**
 * The application menu: the macOS menu bar, and the keyboard shortcuts on every platform. Built as
 * plain data so it can be tested; Electron's menu is made from it at start-up.
 * @param appName The app's name, for the macOS app menu.
 * @param platform The platform, as `process.platform` names it.
 * @param isPackaged Whether Orbit is a released build; the developer tools are only offered when not.
 * @param extensions What the shell and other parts added: Settings, the Go menu, New Message.
 * @param shortcuts The user's own shortcuts (Settings › Shortcuts), by command; `''` for none.
 * @returns Returns the menu.
 */
export function buildAppMenu(
  appName: string,
  platform: string,
  isPackaged: boolean,
  extensions: AppMenuExtensions = new AppMenuExtensions(),
  shortcuts: Readonly<Record<string, string>> = {},
): ReadonlyArray<AppMenuItem> {
  const isMac: boolean = platform === 'darwin';
  const appItems: ReadonlyArray<AppMenuItem> = itemsOf(extensions, AppMenuSection.App);
  const goItems: ReadonlyArray<AppMenuItem> = itemsOf(extensions, AppMenuSection.Go);
  const viewItems: ReadonlyArray<AppMenuItem> = itemsOf(extensions, AppMenuSection.View);
  const tabs: ReadonlyArray<AppMenuItem> = Array.from(
    { length: 9 },
    (_unused: unknown, index: number): AppMenuItem => ({
      label: index === 8 ? 'Last Tab' : `Tab ${String(index + 1)}`,
      command: AppCommand.ShowTab,
      position: index + 1,
      accelerator: `CmdOrCtrl+${String(index + 1)}`,
    }),
  );
  const menu: Array<AppMenuItem> = [];
  if (isMac) {
    menu.push({
      label: appName,
      submenu: [
        { role: 'about' },
        ...group(appItems),
        separator,
        { role: 'services' },
        separator,
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        separator,
        { role: 'quit' },
      ],
    });
  }
  menu.push(
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', command: AppCommand.NewTab, accelerator: 'CmdOrCtrl+T' },
        // ⌘N makes something new in the part showing, and is New Window in the browser (as in other
        // browsers) and wherever there is nothing to make; the window decides, as only it knows
        // which part shows. New Window stays here, without a shortcut, for the other parts.
        { label: 'New', menuCommand: MenuCommand.NewItem, accelerator: 'CmdOrCtrl+N' },
        { label: 'New Window', command: AppCommand.NewWindow },
        { label: 'New Private Window', command: AppCommand.NewPrivateWindow, accelerator: 'CmdOrCtrl+Shift+N' },
        ...itemsOf(extensions, AppMenuSection.File),
        { label: 'Reopen Closed Tab', command: AppCommand.ReopenClosedTab, accelerator: 'CmdOrCtrl+Shift+T' },
        separator,
        { label: 'Open Location…', command: AppCommand.FocusAddress, accelerator: 'CmdOrCtrl+L' },
        separator,
        { label: 'Close Tab', command: AppCommand.CloseTab, accelerator: 'CmdOrCtrl+W' },
        { label: 'Close Window', command: AppCommand.CloseWindow, accelerator: 'CmdOrCtrl+Shift+W' },
        separator,
        // ⌘S saves the page while the browser shows, as in other browsers.
        { label: 'Save Page As…', command: AppCommand.SavePage, accelerator: 'CmdOrCtrl+S' },
        { label: 'Print…', command: AppCommand.Print, accelerator: 'CmdOrCtrl+P' },
        ...(isMac ? [] : [...group(appItems), separator, { role: 'quit' }]),
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        separator,
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'pasteAndMatchStyle' },
        { role: 'selectAll' },
        separator,
        { label: 'Find…', command: AppCommand.Find, accelerator: 'CmdOrCtrl+F' },
        { label: 'Find Next', command: AppCommand.FindNext, accelerator: 'CmdOrCtrl+G' },
        { label: 'Find Previous', command: AppCommand.FindPrevious, accelerator: 'CmdOrCtrl+Shift+G' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload', command: AppCommand.Reload, accelerator: 'CmdOrCtrl+R' },
        { label: 'Reload Ignoring Cache', command: AppCommand.ReloadIgnoringCache, accelerator: 'CmdOrCtrl+Shift+R' },
        separator,
        { label: 'Actual Size', command: AppCommand.ZoomReset, accelerator: 'CmdOrCtrl+0' },
        { label: 'Zoom In', command: AppCommand.ZoomIn, accelerator: 'CmdOrCtrl+Plus' },
        { label: 'Zoom Out', command: AppCommand.ZoomOut, accelerator: 'CmdOrCtrl+-' },
        separator,
        {
          label: 'Show Side Panel',
          command: AppCommand.ToggleSidePanel,
          accelerator: isMac ? 'Ctrl+Cmd+S' : 'Ctrl+Alt+S',
        },
        ...viewItems,
        { role: 'togglefullscreen' },
        separator,
        { label: 'View Page Source', command: AppCommand.ViewSource, accelerator: 'Alt+CmdOrCtrl+U' },
        ...(isPackaged
          ? []
          : [
              separator,
              { label: 'Developer Tools for Page', command: AppCommand.InspectPage, accelerator: 'Alt+CmdOrCtrl+I' },
              { role: 'toggleDevTools', label: 'Developer Tools for Orbit', accelerator: 'Alt+Shift+CmdOrCtrl+I' },
            ]),
      ],
    },
    ...(goItems.length === 0 ? [] : [{ label: 'Go', submenu: goItems }]),
    {
      label: 'History',
      submenu: [
        { label: 'Back', command: AppCommand.Back, accelerator: 'CmdOrCtrl+[' },
        { label: 'Forward', command: AppCommand.Forward, accelerator: 'CmdOrCtrl+]' },
        separator,
        { label: 'Show All History', command: AppCommand.ShowHistory, accelerator: 'CmdOrCtrl+Y' },
        { label: 'Reopen Closed Window', command: AppCommand.ReopenClosedWindow },
      ],
    },
    {
      label: 'Bookmarks',
      submenu: [
        { label: 'Bookmark This Page…', command: AppCommand.BookmarkPage, accelerator: 'CmdOrCtrl+D' },
        { label: 'Show All Bookmarks', command: AppCommand.ShowBookmarks, accelerator: 'Alt+CmdOrCtrl+B' },
      ],
    },
    {
      label: 'Tab',
      submenu: [
        { label: 'Next Tab', command: AppCommand.NextTab, accelerator: 'Ctrl+Tab' },
        { label: 'Previous Tab', command: AppCommand.PreviousTab, accelerator: 'Ctrl+Shift+Tab' },
        // As in Safari and Chrome too: ⇧⌘] and ⇧⌘[.
        { label: 'Next Tab', command: AppCommand.NextTab, accelerator: 'CmdOrCtrl+Shift+]', isHidden: true },
        { label: 'Previous Tab', command: AppCommand.PreviousTab, accelerator: 'CmdOrCtrl+Shift+[', isHidden: true },
        { label: 'Search Tabs…', command: AppCommand.SearchTabs, accelerator: 'CmdOrCtrl+Shift+A' },
        separator,
        ...tabs,
      ],
    },
    {
      label: 'Window',
      role: 'windowMenu',
    },
  );
  return withShortcuts(menu, shortcuts);
}
