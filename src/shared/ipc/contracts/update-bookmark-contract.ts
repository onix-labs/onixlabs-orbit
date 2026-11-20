import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import { updateBookmarkRequestSchema } from '../../browser/update-bookmark-request-schema';
import type { UpdateBookmarkRequest } from '../../browser/update-bookmark-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames a bookmark or folder, or changes a bookmark's address.
 */
export const updateBookmarkContract: InvokeContract<UpdateBookmarkRequest, Bookmarks> = {
  channel: IpcChannel.BrowserUpdateBookmark,
  request: updateBookmarkRequestSchema,
  response: bookmarksSchema,
};
