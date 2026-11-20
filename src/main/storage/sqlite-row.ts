import type { SqliteValue } from './sqlite-value';

/**
 * One row of a query result, by column name.
 */
export type SqliteRow = Readonly<Record<string, SqliteValue>>;
