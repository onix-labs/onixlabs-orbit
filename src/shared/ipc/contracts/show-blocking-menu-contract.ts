import { anchorRequestSchema } from '../../browser/anchor-request-schema';
import type { AnchorRequest } from '../../browser/anchor-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the shield's menu under its button, over the page: what was blocked on the page, and
 * turning blocking off or on for its site. The main process carries out what is chosen.
 */
export const showBlockingMenuContract: InvokeContract<AnchorRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowBlockingMenu,
  request: anchorRequestSchema,
  response: emptyResponseSchema,
};
