import type { BookmarkNode } from '@shared/browser/bookmark-node';

/**
 * Whether a folder holds an item, at any depth, so a folder is never dropped into itself.
 * @param folder The folder.
 * @param id The item.
 * @returns Returns `true` when the item is the folder or inside it.
 */
export function containsBookmarkNode(folder: BookmarkNode, id: string): boolean {
  return folder.id === id || folder.children.some((child: BookmarkNode): boolean => containsBookmarkNode(child, id));
}
