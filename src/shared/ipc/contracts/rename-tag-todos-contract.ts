import type { RenameTodoTagRequest } from '../../todos/rename-todo-tag-request';
import { renameTodoTagRequestSchema } from '../../todos/rename-todo-tag-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames a tag on every to-do that has it.
 */
export const renameTagTodosContract: InvokeContract<RenameTodoTagRequest, TodosOverview> = {
  channel: IpcChannel.TodosRenameTag,
  request: renameTodoTagRequestSchema,
  response: todosOverviewSchema,
};
