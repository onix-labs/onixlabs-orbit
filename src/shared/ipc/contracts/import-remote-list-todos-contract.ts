import type { ImportRemoteListRequest } from '../../todos/import-remote-list-request';
import { importRemoteListRequestSchema } from '../../todos/import-remote-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Copies a service’s list into a new Orbit list linked to it.
 */
export const importRemoteListTodosContract: InvokeContract<ImportRemoteListRequest, TodoList> = {
  channel: IpcChannel.TodosImportRemoteList,
  request: importRemoteListRequestSchema,
  response: todoListSchema,
};
