import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the asking window's tabs.
 */
export const getBrowserStateContract: InvokeContract<EmptyRequest, BrowserState> = {
  channel: IpcChannel.BrowserGetState,
  request: emptyRequestSchema,
  response: browserStateSchema,
};
