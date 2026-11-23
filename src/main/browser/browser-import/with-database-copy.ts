import { copyFile, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** The largest database copied from another browser. */
const mostBytes: number = 1024 * 1024 * 1024;

/**
 * Reads another browser's SQLite database from a copy, so the browser's own file is never opened,
 * locked or changed (it may be running). The copy (with its write-ahead log, which holds the latest
 * changes) is in a folder of its own, deleted afterwards. The database is treated as hostile: no
 * extensions, no functions from its schema, nothing written, and the reader's queries only.
 * @param file The browser's database file.
 * @param read Reads the copy; it runs synchronously, so its queries are bounded.
 * @returns Returns what `read` returned.
 * @throws {Error} When the file can't be copied or isn't a database Orbit can read.
 */
export async function withDatabaseCopy<T>(file: string, read: (database: DatabaseSync) => T): Promise<T> {
  if ((await stat(file)).size > mostBytes) {
    throw new Error('The database is too large to import.');
  }
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-import-'));
  try {
    const copy: string = join(folder, 'copy.sqlite');
    await copyFile(file, copy);
    try {
      await copyFile(`${file}-wal`, `${copy}-wal`);
    } catch {
      // No write-ahead log: everything is in the file.
    }
    const database: DatabaseSync = new DatabaseSync(copy, { allowExtension: false });
    try {
      database.exec('PRAGMA trusted_schema = OFF');
      // Opening folds the log into the copy; from here on nothing is written.
      database.exec('PRAGMA query_only = ON');
      return read(database);
    } finally {
      database.close();
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
