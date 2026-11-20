import { findRequestSchema } from '../../browser/find-request-schema';
import type { FindRequest } from '../../browser/find-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Finds text in a tab's page. The matches arrive as `browser:find-result` events.
 */
export const findContract: InvokeContract<FindRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserFind,
  request: findRequestSchema,
  response: emptyResponseSchema,
};
