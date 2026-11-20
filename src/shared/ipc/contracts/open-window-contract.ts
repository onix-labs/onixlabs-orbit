import { openWindowRequestSchema } from '../../browser/open-window-request-schema';
import type { OpenWindowRequest } from '../../browser/open-window-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens a browser window, ordinary or private.
 */
export const openWindowContract: InvokeContract<OpenWindowRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserOpenWindow,
  request: openWindowRequestSchema,
  response: emptyResponseSchema,
};
