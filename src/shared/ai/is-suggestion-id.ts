import type { SuggestionId } from './suggestion-id';

const shape: RegExp = /^sugg-[A-Za-z0-9-]{1,64}$/;

/**
 * Checks that a value has the shape of an agent's suggestion's id (`sugg-` and a unique suffix).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isSuggestionId(value: unknown): value is SuggestionId {
  return typeof value === 'string' && shape.test(value);
}
