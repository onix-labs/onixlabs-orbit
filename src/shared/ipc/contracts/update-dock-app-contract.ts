import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { UpdateDockAppRequest } from '../../dock/update-dock-app-request';
import { updateDockAppRequestSchema } from '../../dock/update-dock-app-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames, re-homes, re-icons or mutes a docked app, or changes the browser it claims to be.
 */
export const updateDockAppContract: InvokeContract<UpdateDockAppRequest, DockState> = {
  channel: IpcChannel.DockUpdateApp,
  request: updateDockAppRequestSchema,
  response: dockStateSchema,
};
