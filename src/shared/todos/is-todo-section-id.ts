import type { TodoSectionId } from './todo-section-id';

const pattern: RegExp = /^section-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a to-do section's id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTodoSectionId(value: unknown): value is TodoSectionId {
  return typeof value === 'string' && pattern.test(value);
}
