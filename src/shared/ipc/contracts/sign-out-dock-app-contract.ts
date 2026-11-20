import type { DockAppRequest } from '../../dock/dock-app-request';
import { dockAppRequestSchema } from '../../dock/dock-app-request-schema';
import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Signs a docked app out: clears its cookies, storage and cache, and opens its home page again.
 */
export const signOutDockAppContract: InvokeContract<DockAppRequest, DockState> = {
  channel: IpcChannel.DockSignOutApp,
  request: dockAppRequestSchema,
  response: dockStateSchema,
};
