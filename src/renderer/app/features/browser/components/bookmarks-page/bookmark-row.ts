import type { BookmarkNode } from '@shared/browser/bookmark-node';

/**
 * One bookmark or folder on the bookmarks page, with how deep it sits.
 */
export interface BookmarkRow {
  readonly node: BookmarkNode;
  readonly depth: number;
  readonly parentId: string | undefined;
}
