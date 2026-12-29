import * as z from 'zod';

import type { TodoAttachment } from '../../todos/todo-attachment';
import type { TodoAttachmentRequest } from '../../todos/todo-attachment-request';
import { todoAttachmentRequestSchema } from '../../todos/todo-attachment-request-schema';
import { todoAttachmentSchema } from '../../todos/todo-attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Takes a file off a to-do and answers the files left. The file is deleted once nothing (no note
 * and no other to-do) refers to it.
 */
export const removeAttachmentTodosContract: InvokeContract<TodoAttachmentRequest, ReadonlyArray<TodoAttachment>> = {
  channel: IpcChannel.TodosRemoveAttachment,
  request: todoAttachmentRequestSchema,
  response: z.array(todoAttachmentSchema),
};
