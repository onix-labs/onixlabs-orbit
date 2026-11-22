import { countWords } from '@shared/notes/count-words';
import { deriveTitle } from '@shared/notes/derive-title';
import { extractWikiLinks } from '@shared/notes/extract-wiki-links';
import type { ListNotesRequest } from '@shared/notes/list-notes-request';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteLink } from '@shared/notes/note-link';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { NotebookId } from '@shared/notes/notebook-id';
import { plainTextOf } from '@shared/notes/plain-text-of';
import { previewOf } from '@shared/notes/preview-of';
import type { TagCount } from '@shared/notes/tag-count';
import { titleKey } from '@shared/notes/title-key';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { SqliteValue } from '../../storage/sqlite-value';
import { StorageError } from '../../storage/storage-error';
import { buildFtsQuery } from './build-fts-query';
import { escapeLike } from './escape-like';
import { notebookSubtreeSql } from './notebook-subtree-sql';
import type { NoteRecord } from './note-record';
import type { NotesRowMapper } from './notes-row-mapper';

const summaryColumns: string =
  'n.id, n.notebook_id, n.title, n.preview, n.tags, n.is_pinned, n.state, n.created_at, n.updated_at, n.trashed_at, n.word_count';
const noteColumns: string = `${summaryColumns}, n.custom_title, n.body`;
const defaultLimit: number = 500;

/**
 * The notes themselves, with their search entries and links kept in step in the same
 * transaction as every write.
 */
export class NoteStore {
  public constructor(
    private readonly database: Database,
    private readonly rows: NotesRowMapper,
  ) {}

  public async list(request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>> {
    const query: string | undefined = request.query?.trim() === '' ? undefined : request.query?.trim();
    if (query === undefined) {
      return this.listWhere(request, undefined);
    }
    try {
      return await this.listWhere(request, query);
    } catch (error: unknown) {
      // The query is quoted word by word, so this should not happen; if the index is ever
      // unusable, a slower plain match still finds the note.
      if (error instanceof StorageError) {
        return this.listLike(request, query);
      }
      throw error;
    }
  }

  public async get(id: NoteId): Promise<Note | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${noteColumns} FROM notes n WHERE n.id = ?`,
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.note(row);
  }

  public async findByTitle(title: string): Promise<Note | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${noteColumns} FROM notes n WHERE n.title_key = ? AND n.state != ?
       ORDER BY n.state = ? DESC, n.updated_at DESC LIMIT 1`,
      [titleKey(title), NoteState.Trashed, NoteState.Active],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.note(row);
  }

  public async suggest(query: string, limit: number): Promise<ReadonlyArray<NoteLink>> {
    const key: string = titleKey(query);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT n.id, n.title, n.preview, b.name AS notebook FROM notes n
       LEFT JOIN notes_notebooks b ON b.id = n.notebook_id
       WHERE n.state != ? AND n.title_key LIKE ? ESCAPE '\\'
       ORDER BY instr(n.title_key, ?) = 1 DESC, n.updated_at DESC LIMIT ?`,
      [NoteState.Trashed, `%${escapeLike(key)}%`, key, limit],
    );
    return rows.map((row: SqliteRow): NoteLink => {
      const notebook: unknown = row['notebook'];
      const preview: string = this.rows.text(row, 'preview');
      return {
        id: this.rows.noteId(row, 'id'),
        title: this.rows.text(row, 'title'),
        detail: typeof notebook === 'string' && notebook !== '' ? notebook : preview.slice(0, 80),
      };
    });
  }

  public async backlinks(note: Note): Promise<ReadonlyArray<NoteSummary>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${summaryColumns} FROM notes n
       WHERE n.state != ? AND n.id != ?
       AND EXISTS (SELECT 1 FROM notes_links l WHERE l.source_id = n.id
         AND (l.target_id = ? OR (l.target_id IS NULL AND l.target_key = ?)))
       ORDER BY n.updated_at DESC`,
      [NoteState.Trashed, note.id, note.id, titleKey(note.title)],
    );
    return rows.map((row: SqliteRow): NoteSummary => this.rows.summary(row));
  }

  public async tags(): Promise<ReadonlyArray<TagCount>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT j.value AS name, count(*) AS count FROM notes n, json_each(n.tags) j
       WHERE n.state = ? GROUP BY j.value ORDER BY j.value`,
      [NoteState.Active],
    );
    return rows.map((row: SqliteRow): TagCount => ({
      name: this.rows.text(row, 'name'),
      count: this.rows.number(row, 'count'),
    }));
  }

  /**
   * @param before An ISO time.
   * @returns Returns the ids of notes trashed before the time, or of every trashed note.
   */
  public async trashedIds(before?: string): Promise<ReadonlyArray<NoteId>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      before === undefined
        ? 'SELECT id FROM notes WHERE state = ?'
        : 'SELECT id FROM notes WHERE state = ? AND trashed_at < ?',
      before === undefined ? [NoteState.Trashed] : [NoteState.Trashed, before],
    );
    return rows.map((row: SqliteRow): NoteId => this.rows.noteId(row, 'id'));
  }

  /**
   * @param notebookId A notebook, or `undefined` for every note.
   * @returns Returns the everyday and archived notes in the notebook and its sections.
   */
  public async forExport(notebookId: NotebookId | undefined): Promise<ReadonlyArray<Note>> {
    const rows: ReadonlyArray<SqliteRow> =
      notebookId === undefined
        ? await this.database.query(`SELECT ${noteColumns} FROM notes n WHERE n.state != ? ORDER BY n.title, n.seq`, [
            NoteState.Trashed,
          ])
        : await this.database.query(
            `SELECT ${noteColumns} FROM notes n WHERE n.state != ? AND n.notebook_id IN (${notebookSubtreeSql}) ORDER BY n.title, n.seq`,
            [NoteState.Trashed, notebookId],
          );
    return rows.map((row: SqliteRow): Note => this.rows.note(row));
  }

  public async countInNotebook(notebookId: NotebookId): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT count(*) AS count FROM notes WHERE state != ? AND notebook_id IN (${notebookSubtreeSql})`,
      [NoteState.Trashed, notebookId],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? 0 : this.rows.number(row, 'count');
  }

  /**
   * Writes a note, its search entry and its links in one transaction, with any other statements
   * that belong with it (such as a revision).
   * @param record The note.
   * @param extra Statements to run in the same transaction, after the note is written.
   */
  public async save(
    record: NoteRecord,
    extra: ReadonlyArray<SqliteStatement> = [],
    linkTargets: ReadonlyMap<string, NoteId> = new Map<string, NoteId>(),
  ): Promise<void> {
    await this.database.transaction([...this.saveStatements(record, linkTargets), ...extra]);
  }

  /** Runs statements from this store and others (notebooks, revisions) in one transaction. */
  public async run(statements: ReadonlyArray<SqliteStatement>): Promise<void> {
    if (statements.length > 0) {
      await this.database.transaction(statements);
    }
  }

  /**
   * @param record The note.
   * @param linkTargets The notes some of its links were chosen to point at, by the link's title
   * key (when two notes share a title). Other links keep the note they already point at, or are
   * matched by title.
   */
  public saveStatements(
    record: NoteRecord,
    linkTargets: ReadonlyMap<string, NoteId> = new Map<string, NoteId>(),
  ): ReadonlyArray<SqliteStatement> {
    const title: string = deriveTitle(record.customTitle, record.body);
    const tags: string = JSON.stringify(record.tags);
    const keys: ReadonlyArray<string> = [
      ...new Set<string>(extractWikiLinks(record.body).map((target: string): string => titleKey(target))),
    ];
    return [
      { sql: 'DELETE FROM notes_fts WHERE rowid = (SELECT seq FROM notes WHERE id = ?)', parameters: [record.id] },
      {
        sql: `INSERT INTO notes (id, notebook_id, custom_title, title, title_key, body, preview, word_count, tags,
                is_pinned, state, created_at, updated_at, trashed_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (id) DO UPDATE SET notebook_id = excluded.notebook_id, custom_title = excluded.custom_title,
                title = excluded.title, title_key = excluded.title_key, body = excluded.body,
                preview = excluded.preview, word_count = excluded.word_count, tags = excluded.tags,
                is_pinned = excluded.is_pinned, state = excluded.state, created_at = excluded.created_at,
                updated_at = excluded.updated_at, trashed_at = excluded.trashed_at`,
        parameters: [
          record.id,
          record.notebookId ?? null,
          record.customTitle,
          title,
          titleKey(title),
          record.body,
          previewOf(title, record.body),
          countWords(record.body),
          tags,
          record.isPinned ? 1 : 0,
          record.state,
          record.createdAt,
          record.updatedAt,
          record.trashedAt ?? null,
        ],
      },
      {
        sql: 'INSERT INTO notes_fts (rowid, title, body, tags) SELECT seq, ?, ?, ? FROM notes WHERE id = ?',
        parameters: [title, plainTextOf(record.body), record.tags.join(' '), record.id],
      },
      {
        sql: 'DELETE FROM notes_links WHERE source_id = ? AND target_key NOT IN (SELECT value FROM json_each(?))',
        parameters: [record.id, JSON.stringify(keys)],
      },
      ...keys.map((key: string): SqliteStatement => ({
        // A link already written keeps the note it points at (so a rename never breaks it); a new
        // one points at the note chosen, or else the note with that title.
        sql: `INSERT INTO notes_links (source_id, target_key, target_id)
              VALUES (?, ?, COALESCE(?, (SELECT n.id FROM notes n WHERE n.title_key = ? AND n.state != ?
                AND n.id != ? ORDER BY n.state = ? DESC, n.updated_at DESC LIMIT 1)))
              ON CONFLICT (source_id, target_key) DO UPDATE
              SET target_id = COALESCE(?, notes_links.target_id, excluded.target_id)`,
        parameters: [
          record.id,
          key,
          linkTargets.get(key) ?? null,
          key,
          NoteState.Trashed,
          record.id,
          NoteState.Active,
          linkTargets.get(key) ?? null,
        ],
      })),
      // Links written before this note had their title now point at it.
      {
        sql: 'UPDATE notes_links SET target_id = ? WHERE target_id IS NULL AND target_key = ? AND source_id != ?',
        parameters: [record.id, titleKey(title), record.id],
      },
    ];
  }

  /**
   * The notes linking to a note by a title it no longer has, with those links' title keys: the
   * links a rename brings up to date.
   */
  public async staleLinksTo(id: NoteId, currentKey: string): Promise<ReadonlyMap<NoteId, ReadonlySet<string>>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT l.source_id, l.target_key FROM notes_links l JOIN notes n ON n.id = l.source_id
       WHERE l.target_id = ? AND l.target_key != ? AND l.source_id != ? AND n.state != ?`,
      [id, currentKey, id, NoteState.Trashed],
    );
    const stale: Map<NoteId, Set<string>> = new Map<NoteId, Set<string>>();
    for (const row of rows) {
      const source: NoteId = this.rows.noteId(row, 'source_id');
      const keys: Set<string> = stale.get(source) ?? new Set<string>();
      keys.add(this.rows.text(row, 'target_key'));
      stale.set(source, keys);
    }
    return stale;
  }

  /** The note a link in `sourceId` with this title points at, if it points at one. */
  public async linkTarget(sourceId: NoteId, title: string): Promise<Note | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${noteColumns} FROM notes n JOIN notes_links l ON l.target_id = n.id
       WHERE l.source_id = ? AND l.target_key = ? AND n.state != ?`,
      [sourceId, titleKey(title), NoteState.Trashed],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.note(row);
  }

  public deleteStatements(id: NoteId): ReadonlyArray<SqliteStatement> {
    return [
      { sql: 'DELETE FROM notes_fts WHERE rowid = (SELECT seq FROM notes WHERE id = ?)', parameters: [id] },
      { sql: 'DELETE FROM notes_links WHERE source_id = ?', parameters: [id] },
      { sql: 'UPDATE notes_links SET target_id = NULL WHERE target_id = ?', parameters: [id] },
      { sql: 'DELETE FROM notes_revisions WHERE note_id = ?', parameters: [id] },
      { sql: 'DELETE FROM notes WHERE id = ?', parameters: [id] },
    ];
  }

  /** Moves every note in a notebook and its sections to the trash, out of any notebook. */
  public trashNotebookStatements(notebookId: NotebookId, now: string): ReadonlyArray<SqliteStatement> {
    return [
      {
        sql: `UPDATE notes SET state = ?, trashed_at = ?, notebook_id = NULL
              WHERE state != ? AND notebook_id IN (${notebookSubtreeSql})`,
        parameters: [NoteState.Trashed, now, NoteState.Trashed, notebookId],
      },
      {
        sql: `UPDATE notes SET notebook_id = NULL WHERE notebook_id IN (${notebookSubtreeSql})`,
        parameters: [notebookId],
      },
    ];
  }

  private async listWhere(request: ListNotesRequest, query: string | undefined): Promise<ReadonlyArray<NoteSummary>> {
    const conditions: Array<string> = [];
    const parameters: Array<SqliteValue> = [];
    let from: string = 'notes n';
    let columns: string = summaryColumns;
    let order: string = this.orderOf(request);
    if (query !== undefined) {
      const match: string | undefined = buildFtsQuery(query);
      if (match === undefined) {
        return [];
      }
      from = 'notes n JOIN notes_fts f ON f.rowid = n.seq';
      columns = `${summaryColumns}, snippet(notes_fts, 1, '', '', '…', 16) AS snippet`;
      conditions.push('notes_fts MATCH ?');
      parameters.push(match);
      order = 'bm25(notes_fts, 10.0, 1.0, 5.0)';
    }
    this.addFilters(request, conditions, parameters);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ${from} WHERE ${conditions.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`,
      [...parameters, request.limit ?? defaultLimit, request.offset ?? 0],
    );
    return rows.map((row: SqliteRow): NoteSummary => this.withSnippet(row));
  }

  private async listLike(request: ListNotesRequest, query: string): Promise<ReadonlyArray<NoteSummary>> {
    const conditions: Array<string> = ["(n.title LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')"];
    const pattern: string = `%${escapeLike(query)}%`;
    const parameters: Array<SqliteValue> = [pattern, pattern];
    this.addFilters(request, conditions, parameters);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${summaryColumns} FROM notes n WHERE ${conditions.join(' AND ')} ORDER BY ${this.orderOf(request)} LIMIT ? OFFSET ?`,
      [...parameters, request.limit ?? defaultLimit, request.offset ?? 0],
    );
    return rows.map((row: SqliteRow): NoteSummary => this.rows.summary(row));
  }

  private addFilters(request: ListNotesRequest, conditions: Array<string>, parameters: Array<SqliteValue>): void {
    switch (request.scope) {
      case NoteScope.All:
        conditions.push('n.state = ?');
        parameters.push(NoteState.Active);
        break;
      case NoteScope.Pinned:
        conditions.push('n.state = ? AND n.is_pinned = 1');
        parameters.push(NoteState.Active);
        break;
      case NoteScope.Archived:
        conditions.push('n.state = ?');
        parameters.push(NoteState.Archived);
        break;
      case NoteScope.Trash:
        conditions.push('n.state = ?');
        parameters.push(NoteState.Trashed);
        break;
    }
    if (request.notebookId !== undefined) {
      conditions.push(`n.notebook_id IN (${notebookSubtreeSql})`);
      parameters.push(request.notebookId);
    }
    if (request.tag !== undefined && request.tag !== '') {
      conditions.push('EXISTS (SELECT 1 FROM json_each(n.tags) WHERE json_each.value = ?)');
      parameters.push(request.tag);
    }
  }

  // Each order ends on the note's own sequence number, so pages never overlap or skip a note.
  private orderOf(request: ListNotesRequest): string {
    const pinnedFirst: string = request.scope === NoteScope.All ? 'n.is_pinned DESC, ' : '';
    if (request.scope === NoteScope.Trash) {
      return 'n.trashed_at DESC, n.seq ASC';
    }
    switch (request.sort) {
      case NoteSort.Updated:
        return `${pinnedFirst}n.updated_at DESC, n.seq DESC`;
      case NoteSort.Created:
        return `${pinnedFirst}n.created_at DESC, n.seq DESC`;
      case NoteSort.Title:
        return `${pinnedFirst}n.title COLLATE NOCASE ASC, n.seq ASC`;
    }
  }

  private withSnippet(row: SqliteRow): NoteSummary {
    const summary: NoteSummary = this.rows.summary(row);
    const snippet: unknown = row['snippet'];
    if (typeof snippet !== 'string' || snippet.trim() === '') {
      return summary;
    }
    return { ...summary, preview: snippet.replace(/\s+/g, ' ').trim() };
  }
}
