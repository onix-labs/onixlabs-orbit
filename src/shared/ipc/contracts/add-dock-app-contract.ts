import type { AddDockAppRequest } from '../../dock/add-dock-app-request';
import { addDockAppRequestSchema } from '../../dock/add-dock-app-request-schema';
import type { DockAppState } from '../../dock/dock-app-state';
import { dockAppStateSchema } from '../../dock/dock-app-state-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Docks a site as an app, at the end of the dock, and answers with the new app.
 */
export const addDockAppContract: InvokeContract<AddDockAppRequest, DockAppState> = {
  channel: IpcChannel.DockAddApp,
  request: addDockAppRequestSchema,
  response: dockAppStateSchema,
};
