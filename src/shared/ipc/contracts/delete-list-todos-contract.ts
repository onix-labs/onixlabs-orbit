import type { DeleteTodoListRequest } from '../../todos/delete-todo-list-request';
import { deleteTodoListRequestSchema } from '../../todos/delete-todo-list-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a list and its to-dos from Orbit, and at its linked service too when asked.
 */
export const deleteListTodosContract: InvokeContract<DeleteTodoListRequest, TodosOverview> = {
  channel: IpcChannel.TodosDeleteList,
  request: deleteTodoListRequestSchema,
  response: todosOverviewSchema,
};
