import { anchorRequestSchema } from '../../browser/anchor-request-schema';
import type { AnchorRequest } from '../../browser/anchor-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the padlock's menu under it, over the page: the connection, the site's cookies, and
 * clearing them. The main process carries out what is chosen, for the window's own tab.
 */
export const showSiteMenuContract: InvokeContract<AnchorRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowSiteMenu,
  request: anchorRequestSchema,
  response: emptyResponseSchema,
};
