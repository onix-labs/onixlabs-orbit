import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { newTabRequestSchema } from '../../browser/new-tab-request-schema';
import type { NewTabRequest } from '../../browser/new-tab-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens a tab in the asking window and shows it.
 */
export const newTabContract: InvokeContract<NewTabRequest, BrowserState> = {
  channel: IpcChannel.BrowserNewTab,
  request: newTabRequestSchema,
  response: browserStateSchema,
};
