import type { CompleteTodoRequest } from '../../todos/complete-todo-request';
import { completeTodoRequestSchema } from '../../todos/complete-todo-request-schema';
import type { CompleteTodoResult } from '../../todos/complete-todo-result';
import { completeTodoResultSchema } from '../../todos/complete-todo-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Marks a to-do done (making the next one when it repeats), or open again.
 */
export const completeTodoTodosContract: InvokeContract<CompleteTodoRequest, CompleteTodoResult> = {
  channel: IpcChannel.TodosCompleteTodo,
  request: completeTodoRequestSchema,
  response: completeTodoResultSchema,
};
