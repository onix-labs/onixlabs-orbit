import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a tab.
 */
export const activateTabContract: InvokeContract<TabRequest, BrowserState> = {
  channel: IpcChannel.BrowserActivateTab,
  request: tabRequestSchema,
  response: browserStateSchema,
};
