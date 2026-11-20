import type { TodoListRequest } from '../../todos/todo-list-request';
import { todoListRequestSchema } from '../../todos/todo-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Unlinks a list; Orbit keeps every to-do.
 */
export const unlinkListTodosContract: InvokeContract<TodoListRequest, TodoList> = {
  channel: IpcChannel.TodosUnlinkList,
  request: todoListRequestSchema,
  response: todoListSchema,
};
