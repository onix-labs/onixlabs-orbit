import { doneSchema } from '../done-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Syncs every account now.
 */
export const refreshMailContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.MailRefresh,
  request: emptyRequestSchema,
  response: doneSchema,
};
