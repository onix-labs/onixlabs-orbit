import type { UpdateTodoRequest } from '../../todos/update-todo-request';
import { updateTodoRequestSchema } from '../../todos/update-todo-request-schema';
import type { Todo } from '../../todos/todo';
import { todoSchema } from '../../todos/todo-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes a to-do.
 */
export const updateTodoTodosContract: InvokeContract<UpdateTodoRequest, Todo> = {
  channel: IpcChannel.TodosUpdateTodo,
  request: updateTodoRequestSchema,
  response: todoSchema,
};
