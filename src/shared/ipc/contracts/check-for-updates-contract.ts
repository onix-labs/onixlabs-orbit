import type { UpdateStatus } from '../../updates/update-status';
import { updateStatusSchema } from '../../updates/update-status-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Looks for a newer Orbit now. A check that fails says why in the status rather than failing the request.
 */
export const checkForUpdatesContract: InvokeContract<EmptyRequest, UpdateStatus> = {
  channel: IpcChannel.UpdatesCheck,
  request: emptyRequestSchema,
  response: updateStatusSchema,
};
