import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Clears the whole history.
 */
export const clearHistoryContract: InvokeContract<EmptyRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserClearHistory,
  request: emptyRequestSchema,
  response: emptyResponseSchema,
};
