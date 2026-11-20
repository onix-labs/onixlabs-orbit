import type { DockAppRequest } from '../../dock/dock-app-request';
import { dockAppRequestSchema } from '../../dock/dock-app-request-schema';
import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes a docked app, and everything its site stored on this computer.
 */
export const removeDockAppContract: InvokeContract<DockAppRequest, DockState> = {
  channel: IpcChannel.DockRemoveApp,
  request: dockAppRequestSchema,
  response: dockStateSchema,
};
