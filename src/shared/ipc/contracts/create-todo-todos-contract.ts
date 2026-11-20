import type { CreateTodoRequest } from '../../todos/create-todo-request';
import { createTodoRequestSchema } from '../../todos/create-todo-request-schema';
import type { Todo } from '../../todos/todo';
import { todoSchema } from '../../todos/todo-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds a to-do to a list.
 */
export const createTodoTodosContract: InvokeContract<CreateTodoRequest, Todo> = {
  channel: IpcChannel.TodosCreateTodo,
  request: createTodoRequestSchema,
  response: todoSchema,
};
