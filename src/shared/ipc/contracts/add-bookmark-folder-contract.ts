import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import { newBookmarkFolderRequestSchema } from '../../browser/new-bookmark-folder-request-schema';
import type { NewBookmarkFolderRequest } from '../../browser/new-bookmark-folder-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes a bookmark folder.
 */
export const addBookmarkFolderContract: InvokeContract<NewBookmarkFolderRequest, Bookmarks> = {
  channel: IpcChannel.BrowserAddBookmarkFolder,
  request: newBookmarkFolderRequestSchema,
  response: bookmarksSchema,
};
