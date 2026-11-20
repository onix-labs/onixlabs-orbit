// The storage thread's entry point. Opens the database named in workerData and answers requests
// from the main process one at a time.
import { DatabaseSync } from 'node:sqlite';
import { type MessagePort, parentPort, workerData } from 'node:worker_threads';

import { isSqliteRequest } from './is-sqlite-request';
import { SqliteExecutor } from './sqlite-executor';

const path: unknown = workerData;
if (typeof path !== 'string' || parentPort === null) {
  throw new Error('The storage thread needs a database path and a parent.');
}

const database: DatabaseSync = new DatabaseSync(path);
database.exec('PRAGMA journal_mode = WAL');
database.exec('PRAGMA foreign_keys = ON');
const executor: SqliteExecutor = new SqliteExecutor(database);
const port: MessagePort = parentPort;

port.on('message', (message: unknown): void => {
  if (isSqliteRequest(message)) {
    port.postMessage(executor.run(message));
  }
});
