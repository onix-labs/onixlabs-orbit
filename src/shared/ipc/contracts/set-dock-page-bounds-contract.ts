import type { DockPageBoundsRequest } from '../../dock/dock-page-bounds-request';
import { dockPageBoundsRequestSchema } from '../../dock/dock-page-bounds-request-schema';
import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells the main process where the asking window shows a docked app's page, or that it no longer does.
 */
export const setDockPageBoundsContract: InvokeContract<DockPageBoundsRequest, DockState> = {
  channel: IpcChannel.DockSetPageBounds,
  request: dockPageBoundsRequestSchema,
  response: dockStateSchema,
};
