/**
 * Renames an object's `snake_case` keys to `camelCase` (one level deep), so DTOs read from OAuth
 * endpoints follow Orbit's naming. Anything that is not a plain object is returned as it is.
 * @param value The parsed JSON.
 * @returns Returns the value with its keys renamed.
 */
export function camelCaseKeys(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]: [string, unknown]): [string, unknown] => [
      key.replace(/_([a-z])/g, (_match: string, letter: string): string => letter.toUpperCase()),
      entry,
    ]),
  );
}
