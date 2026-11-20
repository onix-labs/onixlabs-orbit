import type { TodoRequest } from '../../todos/todo-request';
import { todoRequestSchema } from '../../todos/todo-request-schema';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a to-do.
 */
export const deleteTodoTodosContract: InvokeContract<TodoRequest, TodosOverview> = {
  channel: IpcChannel.TodosDeleteTodo,
  request: todoRequestSchema,
  response: todosOverviewSchema,
};
