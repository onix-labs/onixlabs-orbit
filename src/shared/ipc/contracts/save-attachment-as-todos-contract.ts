import * as z from 'zod';

import type { TodoAttachmentRequest } from '../../todos/todo-attachment-request';
import { todoAttachmentRequestSchema } from '../../todos/todo-attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves a copy of a to-do's file where the user chooses, in the system's save dialog. Answers
 * whether it was saved (`false` when the user cancels).
 */
export const saveAttachmentAsTodosContract: InvokeContract<TodoAttachmentRequest, boolean> = {
  channel: IpcChannel.TodosSaveAttachmentAs,
  request: todoAttachmentRequestSchema,
  response: z.boolean(),
};
