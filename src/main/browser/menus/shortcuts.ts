import { describeAccelerator, isUsableAccelerator, normalizeAccelerator } from '@shared/menus/accelerator';
import type { ShortcutEntry } from '@shared/menus/shortcut-entry';

import type { AppMenuItem } from './app-menu-item';

/** The shortcuts Electron gives its own items (Copy, Quit…), which a changed shortcut mustn't take. */
const roleAccelerators: Readonly<Record<string, string>> = {
  undo: 'CmdOrCtrl+Z',
  redo: 'Shift+CmdOrCtrl+Z',
  cut: 'CmdOrCtrl+X',
  copy: 'CmdOrCtrl+C',
  paste: 'CmdOrCtrl+V',
  pasteAndMatchStyle: 'Shift+Alt+CmdOrCtrl+V',
  selectAll: 'CmdOrCtrl+A',
  quit: 'CmdOrCtrl+Q',
  hide: 'Cmd+H',
  hideOthers: 'Alt+Cmd+H',
  togglefullscreen: 'Ctrl+Cmd+F',
  toggleDevTools: 'Alt+Shift+CmdOrCtrl+I',
};

/** A menu item the user can give another shortcut, with the menu it is in. */
interface Placed {
  readonly item: AppMenuItem;
  readonly menu: string;
}

/**
 * The id a menu item's shortcut is kept by: its command (with the tab's place, for Tab 1 to 9),
 * or the command a part added. Electron's own items (Copy, Quit…) and hidden aliases have none.
 */
export function shortcutIdOf(item: AppMenuItem): string | undefined {
  if (item.isHidden === true) {
    return undefined;
  }
  if (item.command !== undefined) {
    return item.position === undefined ? item.command : `${item.command}:${String(item.position)}`;
  }
  return item.menuCommand === undefined ? undefined : `menu:${item.menuCommand}`;
}

/**
 * The menu with the user's shortcuts in place of the defaults: a shortcut for an id, or `''` for
 * none.
 * @param items The menu.
 * @param shortcuts The user's shortcuts, by id.
 */
export function withShortcuts(
  items: ReadonlyArray<AppMenuItem>,
  shortcuts: Readonly<Record<string, string>>,
): ReadonlyArray<AppMenuItem> {
  return items.map((item: AppMenuItem): AppMenuItem => {
    const id: string | undefined = shortcutIdOf(item);
    const chosen: string | undefined = id === undefined ? undefined : shortcuts[id];
    const submenu: ReadonlyArray<AppMenuItem> | undefined =
      item.submenu === undefined ? undefined : withShortcuts(item.submenu, shortcuts);
    if (chosen === undefined) {
      return submenu === undefined ? item : { ...item, submenu };
    }
    return { ...item, accelerator: chosen === '' ? undefined : chosen, ...(submenu === undefined ? {} : { submenu }) };
  });
}

/** The menu with none of its commands' shortcuts, while Settings takes new keys. */
export function withoutShortcuts(items: ReadonlyArray<AppMenuItem>): ReadonlyArray<AppMenuItem> {
  return items.map((item: AppMenuItem): AppMenuItem => {
    const submenu: ReadonlyArray<AppMenuItem> | undefined =
      item.submenu === undefined ? undefined : withoutShortcuts(item.submenu);
    const isCommand: boolean = item.command !== undefined || item.menuCommand !== undefined;
    return {
      ...item,
      ...(isCommand ? { accelerator: undefined } : {}),
      ...(submenu === undefined ? {} : { submenu }),
    };
  });
}

/**
 * Every command the user can give a shortcut, in menu order, with its shortcut now and before.
 * @param defaults The menu as built.
 * @param shortcuts The user's shortcuts, by id.
 */
export function listShortcuts(
  defaults: ReadonlyArray<AppMenuItem>,
  shortcuts: Readonly<Record<string, string>>,
): ReadonlyArray<ShortcutEntry> {
  return placed(defaults, '').flatMap(({ item, menu }: Placed): Array<ShortcutEntry> => {
    const id: string | undefined = shortcutIdOf(item);
    if (id === undefined || item.label === undefined) {
      return [];
    }
    const chosen: string | undefined = shortcuts[id];
    const accelerator: string | undefined =
      chosen === undefined ? item.accelerator : chosen === '' ? undefined : chosen;
    return [{ id, label: item.label, menu, accelerator, defaultAccelerator: item.accelerator }];
  });
}

/**
 * Why a shortcut can't be given to a command, or `undefined` when it can.
 * @param id The command.
 * @param accelerator The shortcut, as Electron spells it.
 * @param menu The menu with the user's shortcuts in place.
 * @param platform As `process.platform` names it.
 */
export function shortcutProblem(
  id: string,
  accelerator: string,
  menu: ReadonlyArray<AppMenuItem>,
  platform: string,
): string | undefined {
  if (!isUsableAccelerator(accelerator, platform)) {
    return 'A shortcut needs ⌘, ⌃ or ⌥ with a key (or a function key), so typing is never taken.';
  }
  const wanted: string | undefined = normalizeAccelerator(accelerator, platform);
  for (const { item } of placed(menu, '')) {
    if (shortcutIdOf(item) === id) {
      continue;
    }
    const taken: string | undefined =
      item.accelerator ?? (item.role === undefined ? undefined : roleAccelerators[item.role]);
    if (taken !== undefined && normalizeAccelerator(taken, platform) === wanted) {
      const name: string = item.label ?? roleLabel(item.role ?? '');
      return `${describeAccelerator(accelerator, platform)} is already ${name}.`;
    }
  }
  return undefined;
}

function placed(items: ReadonlyArray<AppMenuItem>, menu: string): ReadonlyArray<Placed> {
  return items.flatMap((item: AppMenuItem): ReadonlyArray<Placed> => {
    if (item.submenu !== undefined) {
      return placed(item.submenu, menu === '' ? (item.label ?? '') : menu);
    }
    return item.isSeparator === true ? [] : [{ item, menu }];
  });
}

function roleLabel(role: string): string {
  const labels: Readonly<Record<string, string>> = {
    undo: 'Undo',
    redo: 'Redo',
    cut: 'Cut',
    copy: 'Copy',
    paste: 'Paste',
    pasteAndMatchStyle: 'Paste and Match Style',
    selectAll: 'Select All',
    quit: 'Quit',
    hide: 'Hide',
    hideOthers: 'Hide Others',
    togglefullscreen: 'Enter Full Screen',
    toggleDevTools: 'Developer Tools for Orbit',
  };
  return labels[role] ?? role;
}
