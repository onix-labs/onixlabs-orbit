import { isTodoListId } from './is-todo-list-id';
import type { TodoListId } from './todo-list-id';

/**
 * Makes a new, random {@link TodoListId}.
 * @returns Returns the id.
 */
export function createTodoListId(): TodoListId {
  const id: string = `list-${crypto.randomUUID()}`;
  if (!isTodoListId(id)) {
    throw new Error('crypto.randomUUID returned something that is not a UUID.');
  }
  return id;
}
