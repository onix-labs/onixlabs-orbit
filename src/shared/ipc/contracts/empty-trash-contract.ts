import * as z from 'zod';

import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes every trashed note for good, answering how many went.
 */
export const emptyTrashContract: InvokeContract<EmptyRequest, number> = {
  channel: IpcChannel.NotesEmptyTrash,
  request: emptyRequestSchema,
  response: z.number().int().nonnegative(),
};
