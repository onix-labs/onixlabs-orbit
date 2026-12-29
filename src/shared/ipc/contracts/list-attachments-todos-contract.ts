import * as z from 'zod';

import type { TodoAttachment } from '../../todos/todo-attachment';
import { todoAttachmentSchema } from '../../todos/todo-attachment-schema';
import type { TodoRequest } from '../../todos/todo-request';
import { todoRequestSchema } from '../../todos/todo-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the files attached to a to-do, oldest first.
 */
export const listAttachmentsTodosContract: InvokeContract<TodoRequest, ReadonlyArray<TodoAttachment>> = {
  channel: IpcChannel.TodosListAttachments,
  request: todoRequestSchema,
  response: z.array(todoAttachmentSchema),
};
