import { doneSchema } from '../done-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Restarts Orbit into the update it has downloaded. Answers `false`, doing nothing, when none is ready.
 */
export const restartToUpdateContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.UpdatesRestart,
  request: emptyRequestSchema,
  response: doneSchema,
};
