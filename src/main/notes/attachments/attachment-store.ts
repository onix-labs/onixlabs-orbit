import { createHash } from 'node:crypto';
import { join } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { noteLimits } from '@shared/notes/note-limits';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { Clock } from '../clock';
import type { NoteFiles } from '../files/note-files';
import { isInsideFolder } from '../files/is-inside-folder';
import { NotesError } from '../notes-error';
import type { NotesRowMapper } from '../storage/notes-row-mapper';
import { ImageTypes } from './image-types';

const dataUrlPattern: RegExp = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$/;

/**
 * Images kept with the notes, as files named by their content's SHA-256 in one folder under the
 * user's data, with a row each for the name they came with. The same image added twice is stored
 * once. Ids are checked against their pattern and the folder before any file is touched, so an id
 * can never name a path outside the folder.
 */
export class AttachmentStore {
  private readonly types: ImageTypes = new ImageTypes();

  public constructor(
    private readonly database: Database,
    private readonly files: NoteFiles,
    private readonly folder: string,
    private readonly rows: NotesRowMapper,
    private readonly clock: Clock,
  ) {}

  public async addDataUrl(fileName: string, dataUrl: string): Promise<Attachment> {
    const match: RegExpExecArray | null = dataUrlPattern.exec(dataUrl);
    const mediaType: string | undefined = match?.[1];
    const extension: string | undefined = mediaType === undefined ? undefined : this.types.extensionFor(mediaType);
    if (match?.[2] === undefined || extension === undefined) {
      throw new NotesError('Only images can be attached.');
    }
    return this.add(fileName, Buffer.from(match[2], 'base64'), extension);
  }

  /**
   * Keeps an image from a file, such as one an imported note refers to.
   * @param path The image's path.
   * @returns Returns the attachment, or `undefined` when the file is not an image Orbit keeps.
   */
  public async addFile(path: string): Promise<Attachment | undefined> {
    const extension: string | undefined = this.types.extensionOf(path);
    if (extension === undefined) {
      return undefined;
    }
    const bytes: Uint8Array = await this.files.read(path);
    const name: string = path.split(/[\\/]/).at(-1) ?? path;
    return this.add(name, bytes, extension);
  }

  public async add(fileName: string, bytes: Uint8Array, extension: string): Promise<Attachment> {
    if (bytes.byteLength === 0 || bytes.byteLength > noteLimits.attachmentBytes) {
      throw new NotesError('The image is empty or too large.');
    }
    const normalized: string = extension === 'jpeg' ? 'jpg' : extension;
    const mediaType: string | undefined = this.types.mediaTypeOf(normalized);
    const id: string = `${createHash('sha256').update(bytes).digest('hex')}.${normalized}`;
    if (mediaType === undefined || !isAttachmentId(id)) {
      throw new NotesError('Only images can be attached.');
    }
    const path: string = this.pathOf(id);
    if ((await this.files.stat(path)) === undefined) {
      await this.files.write(path, bytes);
    }
    const name: string = fileName.trim().slice(0, 255) || id;
    await this.database.transaction([
      {
        sql: `INSERT OR IGNORE INTO notes_attachments (id, file_name, media_type, size, created_at)
              VALUES (?, ?, ?, ?, ?)`,
        parameters: [id, name, mediaType, bytes.byteLength, this.clock.now().toISOString()],
      },
    ]);
    return (await this.get(id)) ?? { id, fileName: name, mediaType, size: bytes.byteLength };
  }

  public async get(id: AttachmentId): Promise<Attachment | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, file_name, media_type, size FROM notes_attachments WHERE id = ?',
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.rows.attachment(row);
  }

  public async read(id: AttachmentId): Promise<AttachmentData | undefined> {
    const bytes: Uint8Array | undefined = await this.bytesOf(id);
    const mediaType: string | undefined = this.types.mediaTypeOf(this.types.extensionOf(id) ?? '');
    if (bytes === undefined || mediaType === undefined) {
      return undefined;
    }
    return { id, dataUrl: `data:${mediaType};base64,${Buffer.from(bytes).toString('base64')}` };
  }

  public async bytesOf(id: AttachmentId): Promise<Uint8Array | undefined> {
    const path: string = this.pathOf(id);
    if ((await this.files.stat(path)) === undefined) {
      return undefined;
    }
    return this.files.read(path);
  }

  /**
   * Deletes the attachments no note or revision refers to any more, after notes leave the trash.
   * @returns Returns how many went.
   */
  public async removeUnused(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT a.id FROM notes_attachments a
       WHERE NOT EXISTS (SELECT 1 FROM notes n WHERE instr(n.body, a.id) > 0)
       AND NOT EXISTS (SELECT 1 FROM notes_revisions r WHERE instr(r.body, a.id) > 0)`,
      [],
    );
    const ids: ReadonlyArray<string> = rows
      .map((row: SqliteRow): unknown => row['id'])
      .filter((id: unknown): id is string => isAttachmentId(id));
    for (const id of ids) {
      await this.files.remove(this.pathOf(id));
    }
    if (ids.length > 0) {
      await this.database.transaction(
        ids.map((id: string) => ({ sql: 'DELETE FROM notes_attachments WHERE id = ?', parameters: [id] })),
      );
    }
    return ids.length;
  }

  private pathOf(id: string): string {
    if (!isAttachmentId(id) || !isInsideFolder(this.folder, id)) {
      throw new NotesError('Not an attachment id.');
    }
    return join(this.folder, id);
  }
}
