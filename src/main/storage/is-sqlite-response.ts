import type { SqliteResponse } from './sqlite-response';

/**
 * Checks that a message from the storage thread is a {@link SqliteResponse}.
 * @param value The message.
 * @returns Returns `true` when it is.
 */
export function isSqliteResponse(value: unknown): value is SqliteResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const id: unknown = Reflect.get(value, 'id');
  const rows: unknown = Reflect.get(value, 'rows');
  const error: unknown = Reflect.get(value, 'error');
  return typeof id === 'number' && Array.isArray(rows) && (error === undefined || typeof error === 'string');
}
