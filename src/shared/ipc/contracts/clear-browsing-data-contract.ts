import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks, over the page, what browsing data to clear, and clears it.
 */
export const clearBrowsingDataContract: InvokeContract<EmptyRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserClearBrowsingData,
  request: emptyRequestSchema,
  response: emptyResponseSchema,
};
