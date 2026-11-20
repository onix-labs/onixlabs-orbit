import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import { NoteState } from '@shared/notes/note-state';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import { createNotebookId } from '../create-notebook-id';
import { notebookSubtreeSql } from './notebook-subtree-sql';
import type { NotesRowMapper } from './notes-row-mapper';

const notebookColumns: string = `b.id, b.parent_id, b.name, b.created_at, b.updated_at,
  (SELECT count(*) FROM notes n WHERE n.notebook_id = b.id AND n.state != ?) AS note_count`;

/**
 * Notebooks and their sections.
 */
export class NotebookStore {
  public constructor(
    private readonly database: Database,
    private readonly rows: NotesRowMapper,
  ) {}

  public async list(): Promise<ReadonlyArray<Notebook>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${notebookColumns} FROM notes_notebooks b ORDER BY b.name COLLATE NOCASE`,
      [NoteState.Trashed],
    );
    return rows.map((row: SqliteRow): Notebook => this.rows.notebook(row));
  }

  public async get(id: NotebookId): Promise<Notebook | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${notebookColumns} FROM notes_notebooks b WHERE b.id = ?`,
      [NoteState.Trashed, id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.notebook(row);
  }

  public async create(name: string, parentId: NotebookId | undefined, now: string): Promise<Notebook> {
    const id: NotebookId = createNotebookId();
    await this.database.transaction([
      {
        sql: 'INSERT INTO notes_notebooks (id, parent_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        parameters: [id, parentId ?? null, name.trim(), now, now],
      },
    ]);
    return { id, parentId, name: name.trim(), noteCount: 0, createdAt: now, updatedAt: now };
  }

  public async rename(id: NotebookId, name: string, now: string): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE notes_notebooks SET name = ?, updated_at = ? WHERE id = ?', parameters: [name.trim(), now, id] },
    ]);
  }

  /** Deletes a notebook and every section under it. */
  public deleteStatements(id: NotebookId): ReadonlyArray<SqliteStatement> {
    return [{ sql: `DELETE FROM notes_notebooks WHERE id IN (${notebookSubtreeSql})`, parameters: [id] }];
  }
}
