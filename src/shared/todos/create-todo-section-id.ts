import { isTodoSectionId } from './is-todo-section-id';
import type { TodoSectionId } from './todo-section-id';

/**
 * Makes a new, random {@link TodoSectionId}.
 * @returns Returns the id.
 */
export function createTodoSectionId(): TodoSectionId {
  const id: string = `section-${crypto.randomUUID()}`;
  if (!isTodoSectionId(id)) {
    throw new Error('crypto.randomUUID returned something that is not a UUID.');
  }
  return id;
}
