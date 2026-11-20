import type { SqliteRequest } from './sqlite-request';
import { SqliteRequestKind } from './sqlite-request-kind';

const kinds: ReadonlySet<string> = new Set<string>(Object.values(SqliteRequestKind));

/**
 * Checks that a message to the storage thread is a {@link SqliteRequest}.
 * @param value The message.
 * @returns Returns `true` when it is.
 */
export function isSqliteRequest(value: unknown): value is SqliteRequest {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const id: unknown = Reflect.get(value, 'id');
  const kind: unknown = Reflect.get(value, 'kind');
  const statements: unknown = Reflect.get(value, 'statements');
  return typeof id === 'number' && typeof kind === 'string' && kinds.has(kind) && Array.isArray(statements);
}
