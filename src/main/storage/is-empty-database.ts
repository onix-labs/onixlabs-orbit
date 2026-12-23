import type { Database } from './database';
import type { SqliteRow } from './sqlite-row';

/**
 * Whether a database has nothing in it yet, not even its layout: Orbit's first start with this
 * data folder. Ask before the migrations run.
 * @param database The database.
 * @returns Returns `true` when it has no tables.
 */
export async function isEmptyDatabase(database: Database): Promise<boolean> {
  const tables: ReadonlyArray<SqliteRow> = await database.query(
    "SELECT name FROM sqlite_master WHERE type = 'table' LIMIT 1",
    [],
  );
  return tables.length === 0;
}
