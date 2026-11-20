import type { SqliteRow } from './sqlite-row';
import type { SqliteStatement } from './sqlite-statement';
import type { SqliteValue } from './sqlite-value';

/**
 * Orbit's local database. Every call is asynchronous, because the work happens on another thread.
 */
export abstract class Database {
  public abstract query(sql: string, parameters: ReadonlyArray<SqliteValue>): Promise<ReadonlyArray<SqliteRow>>;

  public abstract transaction(statements: ReadonlyArray<SqliteStatement>): Promise<void>;

  public abstract close(): Promise<void>;
}
