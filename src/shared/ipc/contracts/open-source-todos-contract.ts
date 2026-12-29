import * as z from 'zod';

import type { TodoRequest } from '../../todos/todo-request';
import { todoRequestSchema } from '../../todos/todo-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens the email or web page a to-do was made from. Only the to-do's id is sent: the main process
 * reads the link from its own copy and checks it again. Answers whether it could be opened.
 */
export const openSourceTodosContract: InvokeContract<TodoRequest, boolean> = {
  channel: IpcChannel.TodosOpenSource,
  request: todoRequestSchema,
  response: z.boolean(),
};
