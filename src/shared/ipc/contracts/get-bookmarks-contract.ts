import { bookmarksSchema } from '../../browser/bookmarks-schema';
import type { Bookmarks } from '../../browser/bookmarks';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the bookmark tree.
 */
export const getBookmarksContract: InvokeContract<EmptyRequest, Bookmarks> = {
  channel: IpcChannel.BrowserGetBookmarks,
  request: emptyRequestSchema,
  response: bookmarksSchema,
};
