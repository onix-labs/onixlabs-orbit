import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Closes a tab.
 */
export const closeTabContract: InvokeContract<TabRequest, BrowserState> = {
  channel: IpcChannel.BrowserCloseTab,
  request: tabRequestSchema,
  response: browserStateSchema,
};
