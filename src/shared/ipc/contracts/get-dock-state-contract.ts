import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the docked apps.
 */
export const getDockStateContract: InvokeContract<EmptyRequest, DockState> = {
  channel: IpcChannel.DockGetState,
  request: emptyRequestSchema,
  response: dockStateSchema,
};
