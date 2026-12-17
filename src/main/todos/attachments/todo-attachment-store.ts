import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoId } from '@shared/todos/todo-id';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteValue } from '../../storage/sqlite-value';

/**
 * Which files each to-do has, in `todo_attachments`: the file's id in the shared attachment store
 * and the name, kind and size it was attached with. The rows go with their to-do (see
 * `TodoStore.deleteTodo`); the files go once nothing refers to them.
 */
export class TodoAttachmentStore {
  public constructor(private readonly database: Database) {}

  /** A to-do's files, in the order they were attached. */
  public async list(todoId: TodoId): Promise<ReadonlyArray<TodoAttachment>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT attachment_id, file_name, media_type, size, added_at FROM todo_attachments WHERE todo_id = ?
        ORDER BY added_at, rowid`,
      [todoId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<TodoAttachment> => {
      const attachment: TodoAttachment | undefined = this.read(row);
      return attachment === undefined ? [] : [attachment];
    });
  }

  public async get(todoId: TodoId, attachmentId: AttachmentId): Promise<TodoAttachment | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT attachment_id, file_name, media_type, size, added_at FROM todo_attachments
        WHERE todo_id = ? AND attachment_id = ?`,
      [todoId, attachmentId],
    );
    return rows[0] === undefined ? undefined : this.read(rows[0]);
  }

  /**
   * Attaches a kept file to a to-do; the same file twice is attached once, under its first name.
   * @param todoId The to-do.
   * @param attachment The file, as the shared store kept it.
   * @param fileName The name it came with this time.
   * @param now When.
   */
  public async add(todoId: TodoId, attachment: Attachment, fileName: string, now: string): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT OR IGNORE INTO todo_attachments (todo_id, attachment_id, file_name, media_type, size, added_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
        parameters: [
          todoId,
          attachment.id,
          fileName.trim().slice(0, 255) || attachment.fileName,
          attachment.mediaType,
          attachment.size,
          now,
        ],
      },
    ]);
  }

  public async remove(todoId: TodoId, attachmentId: AttachmentId): Promise<void> {
    await this.database.transaction([
      {
        sql: 'DELETE FROM todo_attachments WHERE todo_id = ? AND attachment_id = ?',
        parameters: [todoId, attachmentId],
      },
    ]);
  }

  private read(row: SqliteRow): TodoAttachment | undefined {
    const id: SqliteValue | undefined = row['attachment_id'];
    if (!isAttachmentId(id)) {
      return undefined;
    }
    return {
      id,
      fileName: this.text(row['file_name']),
      mediaType: this.text(row['media_type']),
      size: typeof row['size'] === 'number' ? row['size'] : 0,
      addedAt: this.text(row['added_at']),
    };
  }

  private text(value: SqliteValue | undefined): string {
    return typeof value === 'string' ? value : '';
  }
}
