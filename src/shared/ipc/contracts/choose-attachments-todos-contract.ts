import * as z from 'zod';

import type { TodoAttachment } from '../../todos/todo-attachment';
import { todoAttachmentSchema } from '../../todos/todo-attachment-schema';
import type { TodoRequest } from '../../todos/todo-request';
import { todoRequestSchema } from '../../todos/todo-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for files to attach to a to-do (the main process shows the file chooser and reads
 * them, so no path comes from a window) and answers the to-do's files afterwards.
 */
export const chooseAttachmentsTodosContract: InvokeContract<TodoRequest, ReadonlyArray<TodoAttachment>> = {
  channel: IpcChannel.TodosChooseAttachments,
  request: todoRequestSchema,
  response: z.array(todoAttachmentSchema),
};
