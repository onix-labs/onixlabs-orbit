import { createHash } from 'node:crypto';
import type { Stats } from 'node:fs';
import { lstat, mkdir, realpath } from 'node:fs/promises';
import { join } from 'node:path';

import type { AttachmentId } from '@shared/notes/attachment-id';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';

import type { AttachmentStore } from '../attachments/attachment-store';
import type { NotesFolderPlan } from '../export/notes-folder-plan';
import { NotesFolderPlanner } from '../export/notes-folder-planner';
import type { PlannedNoteFile } from '../export/planned-note-file';
import { NotesError } from '../notes-error';
import type { NoteStore } from '../storage/note-store';
import type { NotebookStore } from '../storage/notebook-store';
import type { Clock } from '../clock';
import type { MirrorConfig } from './mirror-config';
import { MirrorFolder } from './mirror-folder';
import type { MirrorStore } from './mirror-store';

/** The folder Orbit makes inside the one the user chooses, so it never mixes with their own files. */
const folderName: string = 'Orbit Notes';
/** How long after a change the copy is brought up to date, so a burst of typing writes once. */
const defaultDelay: number = 1500;

/**
 * Keeps a folder of ordinary Markdown files with their pictures in step with the notes, one way:
 * Orbit writes it and never reads it back. The user points it at iCloud Drive, Dropbox or anywhere,
 * which gives a second copy and a way to read the notes without Orbit. The layout is the export's.
 *
 * Each run works out every file the folder should hold, writes only those whose content changed,
 * and removes only files Orbit itself wrote that no note needs any more (a note renamed, moved,
 * trashed or deleted). Nothing else in the folder is ever touched, and no write can follow a link
 * out of it (see {@link MirrorFolder}).
 */
export class NotesMirror {
  private readonly planner: NotesFolderPlanner = new NotesFolderPlanner();
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private running: Promise<void> = Promise.resolve();
  private readonly listeners: Set<(status: NotesMirrorStatus) => void> = new Set<(status: NotesMirrorStatus) => void>();

  public constructor(
    private readonly store: MirrorStore,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly clock: Clock,
    private readonly delay: number = defaultDelay,
  ) {}

  public onChanged(listener: (status: NotesMirrorStatus) => void): void {
    this.listeners.add(listener);
  }

  public async status(): Promise<NotesMirrorStatus> {
    const config: MirrorConfig | undefined = await this.store.config();
    return {
      folder: config?.folder,
      lastSyncedAt: config?.lastSyncedAt,
      lastError: config?.lastError,
      notes: config?.noteCount ?? 0,
    };
  }

  /** Brings the copy up to date a moment after the notes change. */
  public changed(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout((): void => {
      this.timer = undefined;
      void this.sync();
    }, this.delay);
    this.timer.unref();
  }

  /**
   * Starts the copy in a new "Orbit Notes" folder inside `chosen`, which the user picked.
   * @param chosen The folder.
   * @returns Returns the status once the first run is done.
   */
  public async start(chosen: string): Promise<NotesMirrorStatus> {
    const parent: string = await realpath(chosen);
    const folder: string = join(parent, folderName);
    const existing: Stats | undefined = await this.statOf(folder);
    if (existing === undefined) {
      await mkdir(folder);
    } else if (!existing.isDirectory()) {
      throw new NotesError('“Orbit Notes” in that folder is a link or a file, so Orbit did not use it.');
    }
    await this.store.start(folder, await realpath(folder));
    await this.sync();
    return this.status();
  }

  public async stop(): Promise<NotesMirrorStatus> {
    clearTimeout(this.timer);
    await this.running;
    await this.store.stop();
    const status: NotesMirrorStatus = await this.status();
    this.announce(status);
    return status;
  }

  /** Brings the copy up to date now; runs one at a time. */
  public async sync(): Promise<void> {
    const run: Promise<void> = this.running.then(async (): Promise<void> => this.run());
    this.running = run.catch((): void => undefined);
    return run;
  }

  private async run(): Promise<void> {
    const config: MirrorConfig | undefined = await this.store.config();
    if (config === undefined) {
      return;
    }
    const folder: MirrorFolder = new MirrorFolder(config.folder, config.realPath);
    const written: Map<string, string> = new Map<string, string>(await this.store.files());
    const now: string = this.clock.now().toISOString();
    try {
      await folder.check();
      const plan: NotesFolderPlan = this.planner.plan(
        await this.notes.forExport(undefined),
        await this.notebooks.list(),
        undefined,
      );
      // A file that can't be written is reported and kept as it was; the rest still go ahead.
      let problem: string | undefined = undefined;
      const wanted: Set<string> = new Set<string>();
      for (const file of plan.files) {
        wanted.add(file.path.join('/'));
        try {
          await this.writeNote(folder, file, written);
        } catch (error: unknown) {
          problem ??= this.describe(error);
        }
      }
      for (const id of plan.images) {
        wanted.add(`attachments/${id}`);
        try {
          await this.writeImage(folder, id, written);
        } catch (error: unknown) {
          problem ??= this.describe(error);
        }
      }
      for (const path of [...written.keys()]) {
        if (!wanted.has(path)) {
          await folder.remove(path.split('/'));
          written.delete(path);
        }
      }
      await this.store.recordRun(written, plan.files.length, now, problem);
    } catch (error: unknown) {
      await this.store.recordRun(written, config.noteCount, config.lastSyncedAt ?? now, this.describe(error));
    }
    this.announce(await this.status());
  }

  private async writeNote(folder: MirrorFolder, file: PlannedNoteFile, written: Map<string, string>): Promise<string> {
    const path: string = file.path.join('/');
    const hash: string = createHash('sha256').update(file.content).digest('hex');
    if (written.get(path) !== hash || !(await folder.has(file.path))) {
      await folder.write(file.path, file.content);
      written.set(path, hash);
    }
    return hash;
  }

  /** Copies a picture once: its name is its content's hash, so a copy there is the same. */
  private async writeImage(folder: MirrorFolder, id: AttachmentId, written: Map<string, string>): Promise<boolean> {
    const path: ReadonlyArray<string> = ['attachments', id];
    if (written.has(path.join('/')) && (await folder.has(path))) {
      return true;
    }
    const bytes: Uint8Array | undefined = await this.attachments.bytesOf(id);
    if (bytes === undefined) {
      return false;
    }
    await folder.write(path, bytes);
    written.set(path.join('/'), id);
    return true;
  }

  private describe(error: unknown): string {
    return error instanceof NotesError
      ? error.message
      : 'Orbit could not write to the notes folder. Check that it is there and can be written to.';
  }

  private announce(status: NotesMirrorStatus): void {
    for (const listener of this.listeners) {
      listener(status);
    }
  }

  private async statOf(path: string): Promise<Stats | undefined> {
    try {
      return await lstat(path);
    } catch {
      return undefined;
    }
  }
}
