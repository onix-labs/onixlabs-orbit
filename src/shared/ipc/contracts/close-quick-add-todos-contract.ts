import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Closes the quick-add window once its to-do is added, or on Esc. The app the user was in keeps the
 * keyboard.
 */
export const closeQuickAddTodosContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.TodosCloseQuickAdd,
  request: emptyRequestSchema,
  response: z.boolean(),
};
