import { copyFileSync, existsSync, lstatSync, type Stats } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

import { DatabaseFileState } from './database-file-state';

/**
 * Looks at SQLite files while nothing else has them open: the database before Orbit opens it, and
 * a backup before Orbit restores it. Synchronous, so it runs only at start or on the user's click.
 */
export class SqliteFileInspector {
  /**
   * A quick look at the database Orbit is about to open: that SQLite can read its header and its
   * list of tables. A full check of every page runs later, on the storage thread.
   * @param path The database file.
   * @returns Returns what it found.
   */
  public glance(path: string): DatabaseFileState {
    if (!existsSync(path)) {
      return DatabaseFileState.Missing;
    }
    return this.withDatabase(path, false, (database: DatabaseSync): boolean => {
      database.prepare('SELECT count(*) FROM sqlite_master').all();
      return true;
    });
  }

  /**
   * A full check of a backup: every page is read, and it must be one of Orbit's databases.
   * @param path The backup file.
   * @returns Returns what it found.
   */
  public check(path: string): DatabaseFileState {
    const stats: Stats | undefined = this.statOf(path);
    if (stats === undefined) {
      return DatabaseFileState.Missing;
    }
    if (!stats.isFile()) {
      return DatabaseFileState.Damaged;
    }
    return this.withDatabase(path, true, (database: DatabaseSync): boolean => {
      const results: ReadonlyArray<Record<string, unknown>> = database.prepare('PRAGMA quick_check').all();
      const isSound: boolean = results.length === 1 && results[0]?.['quick_check'] === 'ok';
      const tables: ReadonlyArray<Record<string, unknown>> = database
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'")
        .all();
      return isSound && tables.length === 1;
    });
  }

  /**
   * Copies a database Orbit isn't running into a new, self-contained file, with SQLite's own
   * `VACUUM INTO` (never a plain file copy, which could miss what is still in its journal).
   * @param path The database.
   * @param destination The new file, which must not exist yet.
   */
  public copy(path: string, destination: string): void {
    const database: DatabaseSync = new DatabaseSync(path);
    try {
      database.prepare('VACUUM INTO ?').all(destination);
    } finally {
      database.close();
    }
  }

  /** A plain copy, only for keeping a damaged file that SQLite itself can no longer read. */
  public copyBytes(path: string, destination: string): void {
    copyFileSync(path, destination);
  }

  private withDatabase(path: string, readOnly: boolean, look: (database: DatabaseSync) => boolean): DatabaseFileState {
    let database: DatabaseSync | undefined = undefined;
    try {
      database = new DatabaseSync(path, { readOnly });
      return look(database) ? DatabaseFileState.Healthy : DatabaseFileState.Damaged;
    } catch {
      return DatabaseFileState.Damaged;
    } finally {
      try {
        database?.close();
      } catch {
        // Closing a file SQLite could not read may fail too; there is nothing more to do with it.
      }
    }
  }

  private statOf(path: string): Stats | undefined {
    try {
      return lstatSync(path);
    } catch {
      return undefined;
    }
  }
}
