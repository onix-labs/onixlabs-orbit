import type { NoteTemplate } from '@shared/notes/note-template';
import { titleKey } from '@shared/notes/title-key';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { StorageError } from '../../storage/storage-error';
import type { NotesRowMapper } from './notes-row-mapper';

const columns: string = 'id, name, title, body, tags, is_daily, updated_at';

/**
 * The note templates. Names are unique regardless of case, so saving under a name already used
 * replaces that template.
 */
export class TemplateStore {
  public constructor(
    private readonly database: Database,
    private readonly rows: NotesRowMapper,
  ) {}

  public async list(): Promise<ReadonlyArray<NoteTemplate>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM notes_templates ORDER BY name COLLATE NOCASE`,
      [],
    );
    return rows.map((row: SqliteRow): NoteTemplate => this.templateOf(row));
  }

  public async get(id: number): Promise<NoteTemplate | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM notes_templates WHERE id = ?`,
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.templateOf(row);
  }

  /**
   * Keeps a template under its name, replacing the one of that name.
   * @returns Returns the template as kept.
   */
  public async save(
    name: string,
    title: string,
    body: string,
    tags: ReadonlyArray<string>,
    now: string,
  ): Promise<NoteTemplate> {
    const key: string = titleKey(name);
    await this.database.transaction([
      {
        sql: `INSERT INTO notes_templates (name, name_key, title, body, tags, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (name_key) DO UPDATE SET name = excluded.name, title = excluded.title,
            body = excluded.body, tags = excluded.tags, updated_at = excluded.updated_at`,
        parameters: [name, key, title, body, JSON.stringify(tags), now, now],
      },
    ]);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM notes_templates WHERE name_key = ?`,
      [key],
    );
    const row: SqliteRow | undefined = rows[0];
    if (row === undefined) {
      throw new StorageError('The template was not kept.');
    }
    return this.templateOf(row);
  }

  /** Answers whether there was such a template. */
  public async delete(id: number): Promise<boolean> {
    const found: boolean = (await this.get(id)) !== undefined;
    await this.database.transaction([{ sql: 'DELETE FROM notes_templates WHERE id = ?', parameters: [id] }]);
    return found;
  }

  /** The template the daily note is made from, if one is chosen. */
  public async daily(): Promise<NoteTemplate | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM notes_templates WHERE is_daily = 1 LIMIT 1`,
      [],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.templateOf(row);
  }

  /** Makes the daily note from this template from now on, or from none. */
  public async setDaily(id: number | undefined): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE notes_templates SET is_daily = 0 WHERE is_daily = 1', parameters: [] },
      ...(id === undefined ? [] : [{ sql: 'UPDATE notes_templates SET is_daily = 1 WHERE id = ?', parameters: [id] }]),
    ]);
  }

  private templateOf(row: SqliteRow): NoteTemplate {
    const parsed: unknown = JSON.parse(this.rows.text(row, 'tags'));
    return {
      id: this.rows.number(row, 'id'),
      name: this.rows.text(row, 'name'),
      title: this.rows.text(row, 'title'),
      body: this.rows.text(row, 'body'),
      tags: Array.isArray(parsed) ? parsed.filter((tag: unknown): tag is string => typeof tag === 'string') : [],
      isDaily: this.rows.number(row, 'is_daily') !== 0,
      updatedAt: this.rows.text(row, 'updated_at'),
    };
  }
}
