import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';

import { SqliteExecutor } from './sqlite-executor';
import { SqliteRequestKind } from './sqlite-request-kind';
import type { SqliteResponse } from './sqlite-response';

describe('SqliteExecutor', (): void => {
  let executor: SqliteExecutor;

  beforeEach((): void => {
    const database: DatabaseSync = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL)');
    executor = new SqliteExecutor(database);
  });

  it('answers a query with its rows', (): void => {
    executor.run({
      id: 1,
      kind: SqliteRequestKind.Transaction,
      statements: [{ sql: 'INSERT INTO notes (title) VALUES (?)', parameters: ['Shopping'] }],
    });
    const response: SqliteResponse = executor.run({
      id: 2,
      kind: SqliteRequestKind.Query,
      statements: [{ sql: 'SELECT title FROM notes', parameters: [] }],
    });
    expect(response.rows).toEqual([{ title: 'Shopping' }]);
  });

  it('rolls back every statement of a failed transaction', (): void => {
    const failed: SqliteResponse = executor.run({
      id: 1,
      kind: SqliteRequestKind.Transaction,
      statements: [
        { sql: 'INSERT INTO notes (title) VALUES (?)', parameters: ['Kept?'] },
        { sql: 'INSERT INTO notes (title) VALUES (?)', parameters: [null] },
      ],
    });
    const response: SqliteResponse = executor.run({
      id: 2,
      kind: SqliteRequestKind.Query,
      statements: [{ sql: 'SELECT COUNT(*) AS count FROM notes', parameters: [] }],
    });
    expect(failed.error).toBeDefined();
    expect(response.rows).toEqual([{ count: 0 }]);
  });

  it('reports a failure rather than throwing', (): void => {
    const response: SqliteResponse = executor.run({
      id: 7,
      kind: SqliteRequestKind.Query,
      statements: [{ sql: 'SELECT * FROM missing', parameters: [] }],
    });
    expect(response).toMatchObject({ id: 7, rows: [] });
    expect(response.error).toContain('missing');
  });
});
