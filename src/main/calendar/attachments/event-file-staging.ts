import type { Stats } from 'node:fs';
import { appendFile, copyFile, mkdir, open, readdir, rm, stat, writeFile } from 'node:fs/promises';
import type { FileHandle, FileReadResult } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { isStagedEventFileId } from '@shared/calendar/files/is-staged-event-file-id';
import { largestEventUpload } from '@shared/calendar/files/largest-event-upload';
import type { StageDroppedFileRequest } from '@shared/calendar/files/stage-dropped-file-request';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { StagedEventFileId } from '@shared/calendar/files/staged-event-file-id';

import { safeFileName } from '../../mail/attachments/safe-file-name';
import { safeContentType } from '../../mail/compose/safe-content-type';
import { contentTypeOfName } from './content-type-of-name';
import { EventFileError } from './event-file-error';
import type { StagedUpload } from './staged-upload';

/** Files added to a window and never saved are let go after a day. */
const keepMilliseconds: number = 24 * 60 * 60_000;

/**
 * Keeps the files the user adds to Outlook events, each as a copy in a folder of Orbit's own under
 * a random name, until it has been sent to the account. A file chosen in the file chooser is copied
 * there by the main process, so no path comes from a window; a dropped file arrives from the
 * window a piece at a time, so neither side holds a large file in memory. A window and the queue
 * of changes name files only by their random ids.
 */
export class EventFileStaging {
  /** Files added but not yet part of a saved event, by id. */
  private readonly waiting: Map<StagedEventFileId, StagedUpload> = new Map<StagedEventFileId, StagedUpload>();

  public constructor(
    private readonly folder: string,
    private readonly createId: () => StagedEventFileId,
    private readonly now: () => number,
  ) {}

  /**
   * Keeps a copy of a file the user chose.
   * @param path The file, from the main process's own file chooser.
   * @returns Returns the file kept, or `undefined` when it is empty, not a file, or too large.
   */
  public async addCopy(path: string): Promise<StagedEventFile | undefined> {
    let stats: Stats;
    try {
      stats = await stat(path);
    } catch {
      return undefined;
    }
    if (!stats.isFile() || stats.size === 0 || stats.size > largestEventUpload) {
      return undefined;
    }
    await this.forgetOld();
    const name: string = safeFileName(basename(path));
    const file: StagedEventFile = {
      id: this.createId(),
      name,
      contentType: contentTypeOfName(name),
      size: stats.size,
    };
    await this.ensureFolder();
    await copyFile(path, this.pathOf(file.id));
    // The copy may differ from what was checked if the file changed meanwhile.
    const copied: Stats = await stat(this.pathOf(file.id));
    if (copied.size === 0 || copied.size > largestEventUpload) {
      await rm(this.pathOf(file.id), { force: true });
      return undefined;
    }
    const kept: StagedEventFile = { ...file, size: copied.size };
    this.waiting.set(kept.id, { file: kept, received: copied.size, stagedAt: this.now() });
    return kept;
  }

  /**
   * Starts keeping a dropped file; {@link append} brings its bytes.
   * @param request Its name, type and size.
   * @returns Returns the file, not yet complete.
   */
  public async begin(request: StageDroppedFileRequest): Promise<StagedEventFile> {
    if (request.size <= 0 || request.size > largestEventUpload) {
      throw new EventFileError('The file is empty or larger than Orbit sends.');
    }
    await this.forgetOld();
    const name: string = safeFileName(request.name);
    const file: StagedEventFile = {
      id: this.createId(),
      name,
      contentType: request.contentType === '' ? contentTypeOfName(name) : safeContentType(request.contentType),
      size: request.size,
    };
    await this.ensureFolder();
    await writeFile(this.pathOf(file.id), new Uint8Array(0), { mode: 0o600 });
    this.waiting.set(file.id, { file, received: 0, stagedAt: this.now() });
    return file;
  }

  /**
   * Adds the next piece of a dropped file.
   * @param id The file.
   * @param bytes The piece.
   * @throws EventFileError when the file isn't waiting or the piece would make it larger than it said.
   */
  public async append(id: StagedEventFileId, bytes: Uint8Array): Promise<void> {
    const upload: StagedUpload | undefined = this.waiting.get(id);
    if (upload === undefined || upload.received + bytes.byteLength > upload.file.size) {
      throw new EventFileError('That file is not waiting for more.');
    }
    this.waiting.set(id, { ...upload, received: upload.received + bytes.byteLength });
    await appendFile(this.pathOf(id), bytes);
  }

  /**
   * The files an event is saved with, which from then on belong to its queued changes: they are no
   * longer let go after a day.
   * @param ids Their ids.
   * @returns Returns them, in order.
   * @throws EventFileError when any is unknown or not all of it arrived.
   */
  public claim(ids: ReadonlyArray<StagedEventFileId>): ReadonlyArray<StagedEventFile> {
    const files: ReadonlyArray<StagedEventFile> = ids.map((id: StagedEventFileId): StagedEventFile => {
      const upload: StagedUpload | undefined = this.waiting.get(id);
      if (upload === undefined || upload.received !== upload.file.size) {
        throw new EventFileError('A file added to the event is no longer there. Add it again.');
      }
      return upload.file;
    });
    for (const id of ids) {
      this.waiting.delete(id);
    }
    return files;
  }

  /** Lets go of files the user removed, or never saved. */
  public async release(ids: ReadonlyArray<StagedEventFileId>): Promise<void> {
    for (const id of ids) {
      if (this.waiting.delete(id)) {
        await rm(this.pathOf(id), { force: true });
      }
    }
  }

  /**
   * Reads part of a kept file, to send it.
   * @param id The file.
   * @param offset Where to start.
   * @param length How many bytes at most.
   * @returns Returns the bytes.
   * @throws EventFileError when the file is gone.
   */
  public async read(id: string, offset: number, length: number): Promise<Uint8Array> {
    if (!isStagedEventFileId(id)) {
      throw new EventFileError('The file to attach is no longer there.');
    }
    let handle: FileHandle;
    try {
      handle = await open(this.pathOf(id), 'r');
    } catch (error: unknown) {
      throw new EventFileError('The file to attach is no longer there.', { cause: error });
    }
    try {
      const buffer: Uint8Array = new Uint8Array(length);
      const result: FileReadResult<Uint8Array> = await handle.read(buffer, 0, length, offset);
      return buffer.subarray(0, result.bytesRead);
    } finally {
      await handle.close();
    }
  }

  /** Deletes a file once it has reached the account, or its change was dropped. */
  public async remove(id: string): Promise<void> {
    if (isStagedEventFileId(id)) {
      this.waiting.delete(id);
      await rm(this.pathOf(id), { force: true });
    }
  }

  /**
   * Deletes kept files nothing names any more: those of changes discarded or of events deleted
   * before they were sent. Run at start-up, when no window holds any.
   * @param keep The ids queued changes still name.
   */
  public async sweep(keep: ReadonlySet<string>): Promise<void> {
    let names: ReadonlyArray<string>;
    try {
      names = await readdir(this.folder);
    } catch {
      // No folder yet: nothing was ever kept.
      return;
    }
    for (const name of names) {
      if (!keep.has(name) && !(isStagedEventFileId(name) && this.waiting.has(name))) {
        await rm(join(this.folder, name), { force: true });
      }
    }
  }

  private async forgetOld(): Promise<void> {
    const cutoff: number = this.now() - keepMilliseconds;
    const old: ReadonlyArray<StagedEventFileId> = [...this.waiting]
      .filter(([, upload]: readonly [StagedEventFileId, StagedUpload]): boolean => upload.stagedAt < cutoff)
      .map(([id]: readonly [StagedEventFileId, StagedUpload]): StagedEventFileId => id);
    await this.release(old);
  }

  private async ensureFolder(): Promise<void> {
    await mkdir(this.folder, { recursive: true, mode: 0o700 });
  }

  private pathOf(id: StagedEventFileId): string {
    return join(this.folder, id);
  }
}
