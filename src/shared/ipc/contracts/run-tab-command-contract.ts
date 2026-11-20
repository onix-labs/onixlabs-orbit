import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { tabCommandRequestSchema } from '../../browser/tab-command-request-schema';
import type { TabCommandRequest } from '../../browser/tab-command-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Goes back or forward, reloads or stops a tab.
 */
export const runTabCommandContract: InvokeContract<TabCommandRequest, BrowserState> = {
  channel: IpcChannel.BrowserRunCommand,
  request: tabCommandRequestSchema,
  response: browserStateSchema,
};
