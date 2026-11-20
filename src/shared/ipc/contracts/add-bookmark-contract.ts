import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import { newBookmarkRequestSchema } from '../../browser/new-bookmark-request-schema';
import type { NewBookmarkRequest } from '../../browser/new-bookmark-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Bookmarks a page.
 */
export const addBookmarkContract: InvokeContract<NewBookmarkRequest, Bookmarks> = {
  channel: IpcChannel.BrowserAddBookmark,
  request: newBookmarkRequestSchema,
  response: bookmarksSchema,
};
