import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import { flattenBookmarks } from './flatten-bookmarks';

/**
 * Every bookmark's address, folders left out, in tree order.
 * @param bookmarks The tree.
 * @returns Returns the addresses.
 */
export function bookmarkUrls(bookmarks: Bookmarks): ReadonlyArray<string> {
  return flattenBookmarks(bookmarks).flatMap((node: BookmarkNode): ReadonlyArray<string> =>
    node.url === undefined ? [] : [node.url],
  );
}
