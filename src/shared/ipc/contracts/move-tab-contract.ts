import { browserStateSchema } from '../../browser/browser-state-schema';
import type { BrowserState } from '../../browser/browser-state';
import { moveTabRequestSchema } from '../../browser/move-tab-request-schema';
import type { MoveTabRequest } from '../../browser/move-tab-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves a tab to another place in the strip, as a drag ends.
 */
export const moveTabContract: InvokeContract<MoveTabRequest, BrowserState> = {
  channel: IpcChannel.BrowserMoveTab,
  request: moveTabRequestSchema,
  response: browserStateSchema,
};
