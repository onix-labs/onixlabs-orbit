import type { TodoId } from './todo-id';

/**
 * Puts to-dos in a new order: the first id comes first.
 */
export interface ReorderTodosRequest {
  readonly todoIds: ReadonlyArray<TodoId>;
}
