import type { TodoListId } from './todo-list-id';

const pattern: RegExp = /^list-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a to-do list's id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTodoListId(value: unknown): value is TodoListId {
  return typeof value === 'string' && pattern.test(value);
}
