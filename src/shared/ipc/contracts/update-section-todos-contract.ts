import type { TodoSection } from '../../todos/todo-section';
import { todoSectionSchema } from '../../todos/todo-section-schema';
import type { UpdateTodoSectionRequest } from '../../todos/update-todo-section-request';
import { updateTodoSectionRequestSchema } from '../../todos/update-todo-section-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames a section, or folds or unfolds it.
 */
export const updateSectionTodosContract: InvokeContract<UpdateTodoSectionRequest, TodoSection> = {
  channel: IpcChannel.TodosUpdateSection,
  request: updateTodoSectionRequestSchema,
  response: todoSectionSchema,
};
