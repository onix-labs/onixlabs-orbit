import type { NotebookId } from './notebook-id';

const pattern: RegExp = /^notebook-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Checks that a value has the shape of a notebook's id (`notebook-` followed by a UUID).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isNotebookId(value: unknown): value is NotebookId {
  return typeof value === 'string' && pattern.test(value);
}
