import * as z from 'zod';

import type { AddTodoAttachmentRequest } from '../../todos/add-todo-attachment-request';
import { addTodoAttachmentRequestSchema } from '../../todos/add-todo-attachment-request-schema';
import type { TodoAttachment } from '../../todos/todo-attachment';
import { todoAttachmentSchema } from '../../todos/todo-attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Attaches a file dropped on a to-do, from the bytes the window read, and answers the to-do's files.
 */
export const addAttachmentTodosContract: InvokeContract<AddTodoAttachmentRequest, ReadonlyArray<TodoAttachment>> = {
  channel: IpcChannel.TodosAddAttachment,
  request: addTodoAttachmentRequestSchema,
  response: z.array(todoAttachmentSchema),
};
