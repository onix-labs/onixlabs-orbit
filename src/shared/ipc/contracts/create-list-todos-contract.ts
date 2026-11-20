import type { CreateTodoListRequest } from '../../todos/create-todo-list-request';
import { createTodoListRequestSchema } from '../../todos/create-todo-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds a list.
 */
export const createListTodosContract: InvokeContract<CreateTodoListRequest, TodoList> = {
  channel: IpcChannel.TodosCreateList,
  request: createTodoListRequestSchema,
  response: todoListSchema,
};
