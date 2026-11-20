import { bookmarkRequestSchema } from '../../browser/bookmark-request-schema';
import type { BookmarkRequest } from '../../browser/bookmark-request';
import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes a bookmark, or a folder and everything in it.
 */
export const removeBookmarkContract: InvokeContract<BookmarkRequest, Bookmarks> = {
  channel: IpcChannel.BrowserRemoveBookmark,
  request: bookmarkRequestSchema,
  response: bookmarksSchema,
};
