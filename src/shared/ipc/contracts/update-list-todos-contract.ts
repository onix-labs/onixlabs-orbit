import type { UpdateTodoListRequest } from '../../todos/update-todo-list-request';
import { updateTodoListRequestSchema } from '../../todos/update-todo-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames a list or changes its colour or icon.
 */
export const updateListTodosContract: InvokeContract<UpdateTodoListRequest, TodoList> = {
  channel: IpcChannel.TodosUpdateList,
  request: updateTodoListRequestSchema,
  response: todoListSchema,
};
