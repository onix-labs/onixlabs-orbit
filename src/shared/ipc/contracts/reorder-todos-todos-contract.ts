import type { ReorderTodosRequest } from '../../todos/reorder-todos-request';
import { reorderTodosRequestSchema } from '../../todos/reorder-todos-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts a list’s to-dos in a new order.
 */
export const reorderTodosTodosContract: InvokeContract<ReorderTodosRequest, TodosOverview> = {
  channel: IpcChannel.TodosReorderTodos,
  request: reorderTodosRequestSchema,
  response: todosOverviewSchema,
};
