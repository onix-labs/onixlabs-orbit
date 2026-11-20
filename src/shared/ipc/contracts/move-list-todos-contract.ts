import type { MoveTodoListRequest } from '../../todos/move-todo-list-request';
import { moveTodoListRequestSchema } from '../../todos/move-todo-list-request-schema';
import type { TodoList } from '../../todos/todo-list';
import { todoListSchema } from '../../todos/todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves a list from one service to another.
 */
export const moveListTodosContract: InvokeContract<MoveTodoListRequest, TodoList> = {
  channel: IpcChannel.TodosMoveList,
  request: moveTodoListRequestSchema,
  response: todoListSchema,
};
