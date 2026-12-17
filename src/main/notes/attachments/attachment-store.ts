import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';

import { sniffImageType } from '@shared/files/sniff-image-type';
import { startsWithPdf } from '@shared/files/starts-with-pdf';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { noteLimits } from '@shared/notes/note-limits';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { Clock } from '../clock';
import type { NoteFiles } from '../files/note-files';
import { isInsideFolder } from '../files/is-inside-folder';
import { NotesError } from '../notes-error';
import type { FileStats } from '../files/file-stats';
import type { NotesRowMapper } from '../storage/notes-row-mapper';
import { fileExtensionOf } from './file-extension-of';
import { ImageTypes } from './image-types';

const dataUrlPattern: RegExp = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$/;

/**
 * How long a newly kept file is spared by {@link AttachmentStore.removeUnused}: a file dropped on
 * a note is kept before the note that refers to it is saved, and a clean-up started meanwhile (a
 * to-do deleted) must not take it.
 */
const graceMilliseconds: number = 10 * 60 * 1000;

/**
 * Files kept with the notes and to-dos (pictures, PDFs, anything), named by their content's SHA-256 in one
 * folder under the user's data, with a row each for the name they came with and the kind their
 * bytes showed. The same file added twice is stored once; none may be larger than
 * `noteLimits.attachmentBytes`. Ids are checked against their pattern and the folder before any
 * file is touched, so an id can never name a path outside the folder. Only pictures ever reach a
 * window as `data:` addresses; other files leave only by being opened, previewed or exported.
 */
export class AttachmentStore {
  private readonly types: ImageTypes = new ImageTypes();
  /** When each file was last kept while Orbit runs, by id. */
  private readonly keptAt: Map<string, number> = new Map<string, number>();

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

  /**
   * Keeps any file: a picture (by its name, or by its bytes when the name says nothing) is kept as
   * one, to show in the note; anything else as a file, called a PDF only when its bytes are one.
   * @param fileName The name it came with.
   * @param bytes Its bytes.
   */
  public async addBytes(fileName: string, bytes: Uint8Array): Promise<Attachment> {
    const sniffed: string | undefined = sniffImageType(bytes);
    const picture: string | undefined =
      this.types.extensionOf(fileName) ?? (sniffed === undefined ? undefined : this.types.extensionFor(sniffed));
    if (picture !== undefined) {
      return this.add(fileName, bytes, picture);
    }
    const mediaType: string = startsWithPdf(bytes) ? 'application/pdf' : 'application/octet-stream';
    return this.keep(fileName, bytes, fileExtensionOf(fileName), mediaType);
  }

  /**
   * Keeps a file the user chose in the file chooser, checking its size before reading it.
   * @param path The file's path.
   */
  public async attachFile(path: string): Promise<Attachment> {
    const stats: FileStats | undefined = await this.files.stat(path);
    if (stats === undefined || stats.isDirectory || stats.size === 0 || stats.size > noteLimits.attachmentBytes) {
      throw new NotesError('The file is empty, a folder or too large.');
    }
    return this.addBytes(basename(path), await this.files.read(path));
  }

  public async add(fileName: string, bytes: Uint8Array, extension: string): Promise<Attachment> {
    const normalized: string = extension === 'jpeg' ? 'jpg' : extension;
    const mediaType: string | undefined = this.types.mediaTypeOf(normalized);
    if (mediaType === undefined) {
      throw new NotesError('Only images can be attached.');
    }
    return this.keep(fileName, bytes, normalized, mediaType);
  }

  /** How many files are kept, and the room they take. */
  public async usage(): Promise<AttachmentUsage> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COUNT(*) AS files, COALESCE(SUM(size), 0) AS bytes FROM notes_attachments',
      [],
    );
    const files: unknown = rows[0]?.['files'];
    const bytes: unknown = rows[0]?.['bytes'];
    return {
      files: typeof files === 'number' ? files : 0,
      bytes: typeof bytes === 'number' ? bytes : 0,
    };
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
   * Deletes the attachments nothing refers to any more: no note (in the trash or not), revision or
   * template, and no to-do (the to-dos part keeps its files here too, in `todo_attachments`).
   * Run after notes leave the trash and after to-dos or their files are deleted. A file kept in the
   * last few minutes is spared, as what refers to it may not be saved yet.
   * @returns Returns how many went.
   */
  public async removeUnused(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT a.id FROM notes_attachments a
       WHERE NOT EXISTS (SELECT 1 FROM notes n WHERE instr(n.body, a.id) > 0)
       AND NOT EXISTS (SELECT 1 FROM notes_revisions r WHERE instr(r.body, a.id) > 0)
       AND NOT EXISTS (SELECT 1 FROM notes_templates t WHERE instr(t.body, a.id) > 0)
       AND NOT EXISTS (SELECT 1 FROM todo_attachments d WHERE d.attachment_id = a.id)`,
      [],
    );
    const now: number = this.clock.now().getTime();
    for (const [id, at] of this.keptAt) {
      if (now - at >= graceMilliseconds) {
        this.keptAt.delete(id);
      }
    }
    const ids: ReadonlyArray<string> = rows
      .map((row: SqliteRow): unknown => row['id'])
      .filter((id: unknown): id is string => isAttachmentId(id) && !this.keptAt.has(id));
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

  private async keep(fileName: string, bytes: Uint8Array, extension: string, mediaType: string): Promise<Attachment> {
    if (bytes.byteLength === 0 || bytes.byteLength > noteLimits.attachmentBytes) {
      throw new NotesError('The file is empty or too large.');
    }
    const id: string = `${createHash('sha256').update(bytes).digest('hex')}.${extension}`;
    if (!isAttachmentId(id)) {
      throw new NotesError('That file cannot be attached.');
    }
    this.keptAt.set(id, this.clock.now().getTime());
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

  private pathOf(id: string): string {
    if (!isAttachmentId(id) || !isInsideFolder(this.folder, id)) {
      throw new NotesError('Not an attachment id.');
    }
    return join(this.folder, id);
  }
}
