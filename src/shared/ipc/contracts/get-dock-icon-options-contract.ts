import type { DockAppRequest } from '../../dock/dock-app-request';
import { dockAppRequestSchema } from '../../dock/dock-app-request-schema';
import type { DockIconOptions } from '../../dock/dock-icon-options';
import { dockIconOptionsSchema } from '../../dock/dock-icon-options-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Fetches the icons a docked app's site offers now (its sharp icon and its favicon), for the app's
 * settings to show side by side.
 */
export const getDockIconOptionsContract: InvokeContract<DockAppRequest, DockIconOptions> = {
  channel: IpcChannel.DockGetIconOptions,
  request: dockAppRequestSchema,
  response: dockIconOptionsSchema,
};
