import type { TodoId } from './todo-id';

const pattern: RegExp = /^todo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a to-do's id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTodoId(value: unknown): value is TodoId {
  return typeof value === 'string' && pattern.test(value);
}
