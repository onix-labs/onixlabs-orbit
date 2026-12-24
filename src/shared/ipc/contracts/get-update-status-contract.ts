import type { UpdateStatus } from '../../updates/update-status';
import { updateStatusSchema } from '../../updates/update-status-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks how Orbit's own updates stand.
 */
export const getUpdateStatusContract: InvokeContract<EmptyRequest, UpdateStatus> = {
  channel: IpcChannel.UpdatesGetStatus,
  request: emptyRequestSchema,
  response: updateStatusSchema,
};
