import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { BookmarkMenuItem } from './bookmark-menu-item';

/**
 * The menu of a bookmark or folder in the side panel.
 * @param node The bookmark or folder.
 * @returns Returns the menu's entries.
 */
export function buildBookmarkMenu(node: BookmarkNode): ReadonlyArray<MenuEntry> {
  if (node.kind === BookmarkKind.Bookmark) {
    return [
      { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Open, label: 'Open', icon: 'arrow-right' },
      { kind: MenuEntryKind.Item, id: BookmarkMenuItem.OpenInNewTab, label: 'Open in New Tab', icon: 'plus' },
      { kind: MenuEntryKind.Separator, id: 'open-end', label: '' },
      { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Edit, label: 'Edit…', icon: 'pencil' },
      { kind: MenuEntryKind.Separator, id: 'edit-end', label: '' },
      { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Delete, label: 'Delete', icon: 'trash', destructive: true },
    ];
  }
  return [
    { kind: MenuEntryKind.Item, id: BookmarkMenuItem.NewFolder, label: 'New Folder…', icon: 'folder-plus' },
    { kind: MenuEntryKind.Separator, id: 'new-end', label: '' },
    { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Rename, label: 'Rename…', icon: 'pencil' },
    { kind: MenuEntryKind.Separator, id: 'rename-end', label: '' },
    { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Delete, label: 'Delete', icon: 'trash', destructive: true },
  ];
}
