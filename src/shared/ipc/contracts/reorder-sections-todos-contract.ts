import type { ReorderTodoSectionsRequest } from '../../todos/reorder-todo-sections-request';
import { reorderTodoSectionsRequestSchema } from '../../todos/reorder-todo-sections-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts a list's sections in a new order.
 */
export const reorderSectionsTodosContract: InvokeContract<ReorderTodoSectionsRequest, TodosOverview> = {
  channel: IpcChannel.TodosReorderSections,
  request: reorderTodoSectionsRequestSchema,
  response: todosOverviewSchema,
};
