import type { ReorderTodoListsRequest } from '../../todos/reorder-todo-lists-request';
import { reorderTodoListsRequestSchema } from '../../todos/reorder-todo-lists-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts the lists in a new order.
 */
export const reorderListsTodosContract: InvokeContract<ReorderTodoListsRequest, TodosOverview> = {
  channel: IpcChannel.TodosReorderLists,
  request: reorderTodoListsRequestSchema,
  response: todosOverviewSchema,
};
