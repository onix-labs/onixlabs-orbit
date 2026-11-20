import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import { moveBookmarkRequestSchema } from '../../browser/move-bookmark-request-schema';
import type { MoveBookmarkRequest } from '../../browser/move-bookmark-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves a bookmark or folder.
 */
export const moveBookmarkContract: InvokeContract<MoveBookmarkRequest, Bookmarks> = {
  channel: IpcChannel.BrowserMoveBookmark,
  request: moveBookmarkRequestSchema,
  response: bookmarksSchema,
};
