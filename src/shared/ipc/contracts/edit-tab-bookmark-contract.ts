import { tabAnchorRequestSchema } from '../../browser/tab-anchor-request-schema';
import type { TabAnchorRequest } from '../../browser/tab-anchor-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Bookmarks a tab's page and shows the bookmark's details under the star, over the page, to rename,
 * file in a folder or remove it.
 */
export const editTabBookmarkContract: InvokeContract<TabAnchorRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserEditTabBookmark,
  request: tabAnchorRequestSchema,
  response: emptyResponseSchema,
};
