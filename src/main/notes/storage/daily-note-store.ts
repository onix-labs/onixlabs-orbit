import type { NoteId } from '@shared/notes/note-id';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { NotesRowMapper } from './notes-row-mapper';

/**
 * Which note is each day's daily note, by the day (2026-12-12).
 */
export class DailyNoteStore {
  public constructor(
    private readonly database: Database,
    private readonly rows: NotesRowMapper,
  ) {}

  public async noteOn(day: string): Promise<NoteId | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT note_id FROM notes_daily WHERE day = ?', [
      day,
    ]);
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.noteId(row, 'note_id');
  }

  public async remember(day: string, noteId: NoteId): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO notes_daily (day, note_id) VALUES (?, ?) ON CONFLICT (day) DO UPDATE SET note_id = excluded.note_id',
        parameters: [day, noteId],
      },
    ]);
  }
}
