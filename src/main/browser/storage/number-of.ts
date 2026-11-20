import type { SqliteRow } from '../../storage/sqlite-row';

/**
 * Reads a number column of a row.
 * @param row The row.
 * @param column The column.
 * @returns Returns the number, or 0 when the column is not a number.
 */
export function numberOf(row: SqliteRow, column: string): number {
  const value: unknown = row[column];
  if (typeof value === 'bigint') {
    return Number(value);
  }
  return typeof value === 'number' ? value : 0;
}
