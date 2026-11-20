import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * Reads a text column of a row that may be empty.
 * @param row The row.
 * @param column The column.
 * @returns Returns the text, or `undefined` for `NULL`.
 */
export function optionalTextOf(row: SqliteRow, column: string): string | undefined {
  const value: unknown = row[column];
  return typeof value === 'string' ? value : undefined;
}
