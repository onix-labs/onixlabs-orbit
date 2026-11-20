import type { SqliteValue } from './sqlite-value';

/**
 * One SQL statement and its parameters. Values are always bound, never spliced into the text.
 */
export interface SqliteStatement {
  readonly sql: string;
  readonly parameters: ReadonlyArray<SqliteValue>;
}
