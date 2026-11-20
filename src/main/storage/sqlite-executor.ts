import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

import type { SqliteRequest } from './sqlite-request';
import { SqliteRequestKind } from './sqlite-request-kind';
import type { SqliteResponse } from './sqlite-response';
import type { SqliteRow } from './sqlite-row';
import type { SqliteStatement } from './sqlite-statement';

/**
 * Runs storage requests against an open database. Synchronous, so it only ever runs on the storage
 * thread, never on the main process's event loop.
 */
export class SqliteExecutor {
  public constructor(private readonly database: DatabaseSync) {}

  public run(request: SqliteRequest): SqliteResponse {
    try {
      return { id: request.id, rows: this.execute(request), error: undefined };
    } catch (error: unknown) {
      return { id: request.id, rows: [], error: error instanceof Error ? error.message : String(error) };
    }
  }

  private execute(request: SqliteRequest): ReadonlyArray<SqliteRow> {
    switch (request.kind) {
      case SqliteRequestKind.Query:
        return this.query(request.statements);
      case SqliteRequestKind.Transaction:
        this.transaction(request.statements);
        return [];
      case SqliteRequestKind.Close:
        this.database.close();
        return [];
    }
  }

  private query(statements: ReadonlyArray<SqliteStatement>): ReadonlyArray<SqliteRow> {
    const statement: SqliteStatement | undefined = statements[0];
    if (statement === undefined || statements.length !== 1) {
      throw new Error('A query runs exactly one statement.');
    }
    return this.database.prepare(statement.sql).all(...this.parametersOf(statement));
  }

  private transaction(statements: ReadonlyArray<SqliteStatement>): void {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      for (const statement of statements) {
        this.database.prepare(statement.sql).run(...this.parametersOf(statement));
      }
      this.database.exec('COMMIT');
    } catch (error: unknown) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  private parametersOf(statement: SqliteStatement): Array<SQLInputValue> {
    return [...statement.parameters];
  }
}
