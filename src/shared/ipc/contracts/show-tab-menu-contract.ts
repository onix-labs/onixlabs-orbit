import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a tab's menu at the pointer, over the page. The main process carries out what is chosen.
 */
export const showTabMenuContract: InvokeContract<TabRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowTabMenu,
  request: tabRequestSchema,
  response: emptyResponseSchema,
};
