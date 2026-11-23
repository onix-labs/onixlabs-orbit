import type { MenuEntry } from '@shared/popups/menu-entry';

import { AddressMenuCommand } from './address-menu-command';
import { formatShortcut } from './format-shortcut';
import { MenuEntries } from './menu-entries';

/**
 * The address bar's right-click menu: the editing commands, and Paste and Go.
 * @param hasSelection Whether text is selected in the field.
 * @param clipboardText What the clipboard holds as text.
 * @param platform The platform, for the shortcuts.
 * @returns Returns the menu's lines.
 */
export function buildAddressMenu(
  hasSelection: boolean,
  clipboardText: string,
  platform: string,
): ReadonlyArray<MenuEntry> {
  const canPaste: boolean = clipboardText.trim() !== '';
  return new MenuEntries()
    .item(AddressMenuCommand.Cut, 'Cut', { shortcut: formatShortcut('CmdOrCtrl+X', platform), disabled: !hasSelection })
    .item(AddressMenuCommand.Copy, 'Copy', {
      shortcut: formatShortcut('CmdOrCtrl+C', platform),
      disabled: !hasSelection,
    })
    .item(AddressMenuCommand.Paste, 'Paste', { shortcut: formatShortcut('CmdOrCtrl+V', platform), disabled: !canPaste })
    .item(AddressMenuCommand.PasteAndGo, 'Paste and Go', { disabled: !canPaste })
    .separator()
    .item(AddressMenuCommand.SelectAll, 'Select All', { shortcut: formatShortcut('CmdOrCtrl+A', platform) })
    .build();
}
