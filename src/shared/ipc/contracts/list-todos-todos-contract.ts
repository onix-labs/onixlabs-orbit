import * as z from 'zod';

import type { TodoQuery } from '../../todos/todo-query';
import { todoQuerySchema } from '../../todos/todo-query-schema';
import type { Todo } from '../../todos/todo';
import { todoSchema } from '../../todos/todo-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the to-dos of a list or smart list, optionally searched.
 */
export const listTodosTodosContract: InvokeContract<TodoQuery, ReadonlyArray<Todo>> = {
  channel: IpcChannel.TodosListTodos,
  request: todoQuerySchema,
  response: z.array(todoSchema),
};
