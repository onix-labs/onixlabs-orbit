import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { navigateRequestSchema } from '../../browser/navigate-request-schema';
import type { NavigateRequest } from '../../browser/navigate-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Goes to an address, or searches, in a tab.
 */
export const navigateContract: InvokeContract<NavigateRequest, BrowserState> = {
  channel: IpcChannel.BrowserNavigate,
  request: navigateRequestSchema,
  response: browserStateSchema,
};
