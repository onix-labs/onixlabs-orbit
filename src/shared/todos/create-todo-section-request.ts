import type { TodoListId } from './todo-list-id';

/**
 * Adds a section at the end of a list.
 */
export interface CreateTodoSectionRequest {
  readonly listId: TodoListId;
  readonly name: string;
}
