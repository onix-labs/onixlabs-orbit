import type { SqliteRow } from './sqlite-row';

/**
 * A request waiting for the storage thread's answer.
 */
export interface PendingRequest {
  readonly resolve: (rows: ReadonlyArray<SqliteRow>) => void;
  readonly reject: (error: Error) => void;
}
