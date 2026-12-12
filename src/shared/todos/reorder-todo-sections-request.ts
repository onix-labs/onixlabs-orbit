import type { TodoSectionId } from './todo-section-id';

/**
 * Puts a list's sections in a new order: the first id comes first.
 */
export interface ReorderTodoSectionsRequest {
  readonly sectionIds: ReadonlyArray<TodoSectionId>;
}
