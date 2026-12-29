import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens the small quick-add window, as File › Quick Add To-do does from any part.
 */
export const showQuickAddTodosContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.TodosShowQuickAdd,
  request: emptyRequestSchema,
  response: z.boolean(),
};
