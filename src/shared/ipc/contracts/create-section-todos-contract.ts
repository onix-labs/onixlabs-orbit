import type { CreateTodoSectionRequest } from '../../todos/create-todo-section-request';
import { createTodoSectionRequestSchema } from '../../todos/create-todo-section-request-schema';
import type { TodoSection } from '../../todos/todo-section';
import { todoSectionSchema } from '../../todos/todo-section-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds a section at the end of a list.
 */
export const createSectionTodosContract: InvokeContract<CreateTodoSectionRequest, TodoSection> = {
  channel: IpcChannel.TodosCreateSection,
  request: createTodoSectionRequestSchema,
  response: todoSectionSchema,
};
