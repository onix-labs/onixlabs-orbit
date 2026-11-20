import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { MoveDockAppRequest } from '../../dock/move-dock-app-request';
import { moveDockAppRequestSchema } from '../../dock/move-dock-app-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves a docked app to another place in the dock.
 */
export const moveDockAppContract: InvokeContract<MoveDockAppRequest, DockState> = {
  channel: IpcChannel.DockMoveApp,
  request: moveDockAppRequestSchema,
  response: dockStateSchema,
};
