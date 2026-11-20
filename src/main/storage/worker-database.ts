import { Worker } from 'node:worker_threads';

import { Database } from './database';
import { isSqliteResponse } from './is-sqlite-response';
import type { PendingRequest } from './pending-request';
import { SqliteRequestKind } from './sqlite-request-kind';
import type { SqliteRow } from './sqlite-row';
import type { SqliteStatement } from './sqlite-statement';
import type { SqliteValue } from './sqlite-value';
import { StorageError } from './storage-error';

/**
 * A {@link Database} that runs on its own thread, so reads and writes never freeze the main process.
 */
export class WorkerDatabase extends Database {
  private readonly pending: Map<number, PendingRequest> = new Map<number, PendingRequest>();
  private nextId: number = 1;

  public constructor(private readonly worker: Worker) {
    super();
    worker.on('message', (message: unknown): void => {
      this.settle(message);
    });
    worker.on('error', (error: Error): void => {
      this.failAll(new StorageError('The storage thread stopped.', { cause: error }));
    });
  }

  public static open(workerPath: string, databasePath: string): WorkerDatabase {
    return new WorkerDatabase(new Worker(workerPath, { workerData: databasePath }));
  }

  public async query(sql: string, parameters: ReadonlyArray<SqliteValue>): Promise<ReadonlyArray<SqliteRow>> {
    return this.send(SqliteRequestKind.Query, [{ sql, parameters }]);
  }

  public async transaction(statements: ReadonlyArray<SqliteStatement>): Promise<void> {
    await this.send(SqliteRequestKind.Transaction, statements);
  }

  public async close(): Promise<void> {
    await this.send(SqliteRequestKind.Close, []);
    await this.worker.terminate();
  }

  private async send(
    kind: SqliteRequestKind,
    statements: ReadonlyArray<SqliteStatement>,
  ): Promise<ReadonlyArray<SqliteRow>> {
    const id: number = this.nextId++;
    return new Promise<ReadonlyArray<SqliteRow>>(
      (resolve: (rows: ReadonlyArray<SqliteRow>) => void, reject: (error: Error) => void): void => {
        this.pending.set(id, { resolve, reject });
        this.worker.postMessage({ id, kind, statements });
      },
    );
  }

  private settle(message: unknown): void {
    if (!isSqliteResponse(message)) {
      return;
    }
    const request: PendingRequest | undefined = this.pending.get(message.id);
    this.pending.delete(message.id);
    if (message.error === undefined) {
      request?.resolve(message.rows);
    } else {
      request?.reject(new StorageError(message.error));
    }
  }

  private failAll(error: StorageError): void {
    for (const request of this.pending.values()) {
      request.reject(error);
    }
    this.pending.clear();
  }
}
