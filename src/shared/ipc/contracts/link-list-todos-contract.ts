import type { LinkTodoListRequest } from '../../todos/link-todo-list-request';
import { linkTodoListRequestSchema } from '../../todos/link-todo-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Links a list to one outside service and syncs it.
 */
export const linkListTodosContract: InvokeContract<LinkTodoListRequest, TodoList> = {
  channel: IpcChannel.TodosLinkList,
  request: linkTodoListRequestSchema,
  response: todoListSchema,
};
