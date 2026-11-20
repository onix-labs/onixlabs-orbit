import { DatabaseSync } from 'node:sqlite';

import { Database } from './database';
import { SqliteExecutor } from './sqlite-executor';
import { SqliteRequestKind } from './sqlite-request-kind';
import type { SqliteResponse } from './sqlite-response';
import type { SqliteRow } from './sqlite-row';
import type { SqliteStatement } from './sqlite-statement';
import type { SqliteValue } from './sqlite-value';
import { StorageError } from './storage-error';

/**
 * A {@link Database} that runs on the calling thread. For tests and tools only: in the app, use
 * {@link WorkerDatabase} so storage never blocks the main process.
 */
export class InProcessDatabase extends Database {
  private readonly executor: SqliteExecutor;
  private nextId: number = 1;

  public constructor(path: string = ':memory:') {
    super();
    this.executor = new SqliteExecutor(new DatabaseSync(path));
  }

  public async query(sql: string, parameters: ReadonlyArray<SqliteValue>): Promise<ReadonlyArray<SqliteRow>> {
    return this.send(SqliteRequestKind.Query, [{ sql, parameters }]);
  }

  public async transaction(statements: ReadonlyArray<SqliteStatement>): Promise<void> {
    await this.send(SqliteRequestKind.Transaction, statements);
  }

  public async close(): Promise<void> {
    await this.send(SqliteRequestKind.Close, []);
  }

  private async send(
    kind: SqliteRequestKind,
    statements: ReadonlyArray<SqliteStatement>,
  ): Promise<ReadonlyArray<SqliteRow>> {
    const response: SqliteResponse = this.executor.run({ id: this.nextId++, kind, statements });
    if (response.error !== undefined) {
      throw new StorageError(response.error);
    }
    return Promise.resolve(response.rows);
  }
}
