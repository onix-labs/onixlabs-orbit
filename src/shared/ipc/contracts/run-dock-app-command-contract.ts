import type { DockAppCommandRequest } from '../../dock/dock-app-command-request';
import { dockAppCommandRequestSchema } from '../../dock/dock-app-command-request-schema';
import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Goes back, forward, reloads or goes home in a docked app's page.
 */
export const runDockAppCommandContract: InvokeContract<DockAppCommandRequest, DockState> = {
  channel: IpcChannel.DockRunCommand,
  request: dockAppCommandRequestSchema,
  response: dockStateSchema,
};
