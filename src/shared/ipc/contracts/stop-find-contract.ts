import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Stops finding in a tab's page and clears the highlights.
 */
export const stopFindContract: InvokeContract<TabRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserStopFind,
  request: tabRequestSchema,
  response: emptyResponseSchema,
};
