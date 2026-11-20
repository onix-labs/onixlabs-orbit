import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens the tab closed most recently in the asking window again.
 */
export const reopenClosedTabContract: InvokeContract<EmptyRequest, BrowserState> = {
  channel: IpcChannel.BrowserReopenClosedTab,
  request: emptyRequestSchema,
  response: browserStateSchema,
};
