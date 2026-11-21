import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { BookmarkMenuItem } from './bookmark-menu-item';

/**
 * The menu of a bookmark or folder in the side panel. The bookmarks bar and other bookmarks are
 * fixed folders: things can be made in them, but they can't be renamed or deleted.
 * @param node The bookmark or folder.
 * @param isFixed Whether it is one of the fixed folders.
 * @returns Returns the menu's entries.
 */
export function buildBookmarkMenu(node: BookmarkNode, isFixed: boolean): ReadonlyArray<MenuEntry> {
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
  const newFolder: MenuEntry = {
    kind: MenuEntryKind.Item,
    id: BookmarkMenuItem.NewFolder,
    label: 'New Folder…',
    icon: 'folder-plus',
  };
  if (isFixed) {
    return [newFolder];
  }
  return [
    newFolder,
    { kind: MenuEntryKind.Separator, id: 'new-end', label: '' },
    { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Rename, label: 'Rename…', icon: 'pencil' },
    { kind: MenuEntryKind.Separator, id: 'rename-end', label: '' },
    { kind: MenuEntryKind.Item, id: BookmarkMenuItem.Delete, label: 'Delete', icon: 'trash', destructive: true },
  ];
}
