import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { MirrorConfig } from './mirror-config';

/**
 * The plain-file copy's folder (`notes_mirror`, one row) and the files Orbit wrote there with
 * their hashes (`notes_mirror_files`).
 */
export class MirrorStore {
  public constructor(private readonly database: Database) {}

  public async config(): Promise<MirrorConfig | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT folder, real_path, last_synced_at, last_error, note_count FROM notes_mirror WHERE id = 1',
      [],
    );
    const row: SqliteRow | undefined = rows[0];
    if (row === undefined || typeof row['folder'] !== 'string' || typeof row['real_path'] !== 'string') {
      return undefined;
    }
    return {
      folder: row['folder'],
      realPath: row['real_path'],
      lastSyncedAt: typeof row['last_synced_at'] === 'string' ? row['last_synced_at'] : undefined,
      lastError: typeof row['last_error'] === 'string' ? row['last_error'] : undefined,
      noteCount: Number(row['note_count'] ?? 0),
    };
  }

  /** Points the copy at a new folder, forgetting the files written to the old one. */
  public async start(folder: string, realPath: string): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM notes_mirror_files', parameters: [] },
      {
        sql: `INSERT INTO notes_mirror (id, folder, real_path) VALUES (1, ?, ?)
              ON CONFLICT (id) DO UPDATE SET folder = excluded.folder, real_path = excluded.real_path,
              last_synced_at = NULL, last_error = NULL, note_count = 0`,
        parameters: [folder, realPath],
      },
    ]);
  }

  public async stop(): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM notes_mirror_files', parameters: [] },
      { sql: 'DELETE FROM notes_mirror', parameters: [] },
    ]);
  }

  /** The files Orbit wrote, by their path inside the folder (with `/`), and their hashes. */
  public async files(): Promise<ReadonlyMap<string, string>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT path, hash FROM notes_mirror_files', []);
    const files: Map<string, string> = new Map<string, string>();
    for (const row of rows) {
      if (typeof row['path'] === 'string' && typeof row['hash'] === 'string') {
        files.set(row['path'], row['hash']);
      }
    }
    return files;
  }

  public async recordRun(
    files: ReadonlyMap<string, string>,
    noteCount: number,
    syncedAt: string,
    error: string | undefined,
  ): Promise<void> {
    const statements: Array<SqliteStatement> = [{ sql: 'DELETE FROM notes_mirror_files', parameters: [] }];
    for (const [path, hash] of files) {
      statements.push({ sql: 'INSERT INTO notes_mirror_files (path, hash) VALUES (?, ?)', parameters: [path, hash] });
    }
    statements.push({
      sql: 'UPDATE notes_mirror SET last_synced_at = ?, last_error = ?, note_count = ? WHERE id = 1',
      parameters: [syncedAt, error ?? null, noteCount],
    });
    await this.database.transaction(statements);
  }

  public async recordError(error: string): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE notes_mirror SET last_error = ? WHERE id = 1', parameters: [error] },
    ]);
  }
}
