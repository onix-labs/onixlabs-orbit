import type { SqliteRequestKind } from './sqlite-request-kind';
import type { SqliteStatement } from './sqlite-statement';

/**
 * A message to the storage thread. A query runs its one statement and answers with rows; a
 * transaction runs all its statements, or none of them.
 */
export interface SqliteRequest {
  readonly id: number;
  readonly kind: SqliteRequestKind;
  readonly statements: ReadonlyArray<SqliteStatement>;
}
