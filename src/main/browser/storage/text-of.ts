import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * Reads a text column of a row.
 * @param row The row.
 * @param column The column.
 * @returns Returns the text, or `''` when the column is not text.
 */
export function textOf(row: SqliteRow, column: string): string {
  const value: unknown = row[column];
  return typeof value === 'string' ? value : '';
}
