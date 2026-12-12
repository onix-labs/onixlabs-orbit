import type { TodoTagRequest } from '../../todos/todo-tag-request';
import { todoTagRequestSchema } from '../../todos/todo-tag-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Takes a tag off every to-do that has it; the to-dos stay.
 */
export const deleteTagTodosContract: InvokeContract<TodoTagRequest, TodosOverview> = {
  channel: IpcChannel.TodosDeleteTag,
  request: todoTagRequestSchema,
  response: todosOverviewSchema,
};
