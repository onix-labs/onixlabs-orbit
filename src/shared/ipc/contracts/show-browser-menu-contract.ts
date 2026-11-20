import { anchorRequestSchema } from '../../browser/anchor-request-schema';
import type { AnchorRequest } from '../../browser/anchor-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the browser's menu under its button, over the page. The main process carries out what is
 * chosen.
 */
export const showBrowserMenuContract: InvokeContract<AnchorRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowBrowserMenu,
  request: anchorRequestSchema,
  response: emptyResponseSchema,
};
