import type { SqliteRow } from './sqlite-row';

/**
 * The storage thread's answer. `error` is set when the request failed.
 */
export interface SqliteResponse {
  readonly id: number;
  readonly rows: ReadonlyArray<SqliteRow>;
  readonly error: string | undefined;
}
