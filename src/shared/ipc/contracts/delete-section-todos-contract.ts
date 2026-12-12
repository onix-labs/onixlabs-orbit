import type { TodoSectionRequest } from '../../todos/todo-section-request';
import { todoSectionRequestSchema } from '../../todos/todo-section-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a section; its to-dos stay in the list, outside any section.
 */
export const deleteSectionTodosContract: InvokeContract<TodoSectionRequest, TodosOverview> = {
  channel: IpcChannel.TodosDeleteSection,
  request: todoSectionRequestSchema,
  response: todosOverviewSchema,
};
