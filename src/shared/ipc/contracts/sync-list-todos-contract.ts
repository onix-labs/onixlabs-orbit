import type { TodoListRequest } from '../../todos/todo-list-request';
import { todoListRequestSchema } from '../../todos/todo-list-request-schema';
import type { TodoSyncResult } from '../../todos/todo-sync-result';
import { todoSyncResultSchema } from '../../todos/todo-sync-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Syncs a linked list now.
 */
export const syncListTodosContract: InvokeContract<TodoListRequest, TodoSyncResult> = {
  channel: IpcChannel.TodosSyncList,
  request: todoListRequestSchema,
  response: todoSyncResultSchema,
};
