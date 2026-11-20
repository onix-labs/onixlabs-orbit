import type { TodoStepId } from './todo-step-id';

const pattern: RegExp = /^step-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a to-do's step's id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTodoStepId(value: unknown): value is TodoStepId {
  return typeof value === 'string' && pattern.test(value);
}
