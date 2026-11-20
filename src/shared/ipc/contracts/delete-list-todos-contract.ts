import type { TodoListRequest } from '../../todos/todo-list-request';
import { todoListRequestSchema } from '../../todos/todo-list-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a list and its to-dos from Orbit.
 */
export const deleteListTodosContract: InvokeContract<TodoListRequest, TodosOverview> = {
  channel: IpcChannel.TodosDeleteList,
  request: todoListRequestSchema,
  response: todosOverviewSchema,
};
