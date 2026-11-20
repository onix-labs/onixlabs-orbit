import type { NoteId } from '@shared/notes/note-id';
import { noteLimits } from '@shared/notes/note-limits';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import type { Note } from '@shared/notes/note';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { NotesRowMapper } from './notes-row-mapper';

/**
 * Earlier versions of notes, the newest `noteLimits.revisionsKept` of each.
 */
export class RevisionStore {
  public constructor(
    private readonly database: Database,
    private readonly rows: NotesRowMapper,
  ) {}

  public async list(noteId: NoteId): Promise<ReadonlyArray<NoteRevision>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, note_id, title, created_at, word_count FROM notes_revisions WHERE note_id = ? ORDER BY id DESC',
      [noteId],
    );
    return rows.map((row: SqliteRow): NoteRevision => this.rows.revision(row));
  }

  public async get(id: number): Promise<NoteRevisionDetail | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, note_id, custom_title, title, body, created_at, word_count FROM notes_revisions WHERE id = ?',
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.revisionDetail(row);
  }

  public async latest(noteId: NoteId): Promise<NoteRevisionDetail | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT id, note_id, custom_title, title, body, created_at, word_count FROM notes_revisions
       WHERE note_id = ? ORDER BY id DESC LIMIT 1`,
      [noteId],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.revisionDetail(row);
  }

  /**
   * Keeps a note's current text as a revision, and lets the oldest go past the limit.
   * @param note The note as it stands before the change.
   * @param now The time.
   * @returns Returns the statements, for the transaction that changes the note.
   */
  public keepStatements(note: Note, now: string): ReadonlyArray<SqliteStatement> {
    return [
      {
        sql: `INSERT INTO notes_revisions (note_id, custom_title, title, body, word_count, created_at)
              VALUES (?, ?, ?, ?, ?, ?)`,
        parameters: [note.id, note.customTitle, note.title, note.body, note.wordCount, now],
      },
      {
        sql: `DELETE FROM notes_revisions WHERE note_id = ? AND id NOT IN
              (SELECT id FROM notes_revisions WHERE note_id = ? ORDER BY id DESC LIMIT ?)`,
        parameters: [note.id, note.id, noteLimits.revisionsKept],
      },
    ];
  }
}
