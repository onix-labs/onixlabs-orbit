import { isTodoId } from './is-todo-id';
import type { TodoId } from './todo-id';

/**
 * Makes a new, random {@link TodoId}.
 * @returns Returns the id.
 */
export function createTodoId(): TodoId {
  const id: string = `todo-${crypto.randomUUID()}`;
  if (!isTodoId(id)) {
    throw new Error('crypto.randomUUID returned something that is not a UUID.');
  }
  return id;
}
