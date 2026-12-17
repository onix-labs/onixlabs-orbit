/**
 * Whether a property Graph or Gmail sent says something: not null, not false, not empty.
 * @param value A property's value from a checked answer.
 * @returns Returns `true` when it is set.
 */
export function hasValue(value: unknown): boolean {
  if (value === undefined || value === null || value === false || value === '') {
    return false;
  }
  return !Array.isArray(value) || value.length > 0;
}
