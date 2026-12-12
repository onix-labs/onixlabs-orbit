import { join, posix } from 'node:path';

import type { ExportResult } from '@shared/notes/export-result';
import { ImportSource } from '@shared/notes/import-source';
import type { ImportResult } from '@shared/notes/import-result';
import type { Note } from '@shared/notes/note';
import type { NoteExportFormat } from '@shared/notes/note-export-format';
import type { NoteId } from '@shared/notes/note-id';
import type { NotebookId } from '@shared/notes/notebook-id';

import type { NotesDialogs } from './dialogs/notes-dialogs';
import type { NoteExporter } from './export/note-exporter';
import { safeFileName } from './export/safe-file-name';
import type { FileEntry } from './files/file-entry';
import type { NoteFiles } from './files/note-files';
import type { AppleNotesImporter } from './import/apple/apple-notes-importer';
import type { EvernoteImporter } from './import/evernote/evernote-importer';
import type { NoteImporter } from './import/note-importer';
import type { ZipArchive } from './import/zip-archive';
import { NotesError } from './notes-error';
import type { NotesNotifier } from './notes-notifier';
import type { NotesService } from './notes-service';

/**
 * Import and export as the user asks for them from a window: shows the dialog, then does the
 * work. A Notion .zip is unpacked into a throwaway folder under the user's data first (with any
 * "Part" archives inside it), and the folder is removed afterwards, whatever happens.
 */
export class NotesTransfer {
  public constructor(
    private readonly dialogs: NotesDialogs,
    private readonly files: NoteFiles,
    private readonly importer: NoteImporter,
    private readonly evernote: EvernoteImporter,
    private readonly appleNotes: AppleNotesImporter,
    private readonly exporter: NoteExporter,
    private readonly archives: ZipArchive,
    private readonly service: NotesService,
    private readonly notifier: NotesNotifier,
    private readonly scratchFolder: string,
  ) {}

  public async importNotes(source: ImportSource, senderId: number): Promise<ImportResult | undefined> {
    if (source === ImportSource.Evernote) {
      return this.importEvernote(senderId);
    }
    if (source === ImportSource.AppleNotes) {
      return this.importAppleNotes();
    }
    const chosen: string | undefined =
      source === ImportSource.Notion
        ? await this.dialogs.chooseNotionExport(senderId)
        : await this.dialogs.chooseImportFolder(senderId);
    if (chosen === undefined) {
      return undefined;
    }
    const result: ImportResult = chosen.toLowerCase().endsWith('.zip')
      ? await this.importArchive(chosen)
      : await this.service.serially(async (): Promise<ImportResult> => this.importer.importFolder(chosen, source));
    this.notifier.changed(undefined);
    return result;
  }

  public async exportNotes(notebookId: NotebookId | undefined, senderId: number): Promise<ExportResult | undefined> {
    const folder: string | undefined = await this.dialogs.chooseExportFolder(senderId);
    if (folder === undefined) {
      return undefined;
    }
    const result: ExportResult = await this.exporter.exportNotes(folder, notebookId);
    this.dialogs.reveal(result.path);
    return result;
  }

  public async exportNote(id: NoteId, format: NoteExportFormat, senderId: number): Promise<ExportResult | undefined> {
    const note: Note = await this.noteOf(id);
    const file: string | undefined = await this.dialogs.chooseExportFile(senderId, safeFileName(note.title), format);
    if (file === undefined) {
      return undefined;
    }
    const result: ExportResult = await this.exporter.exportNote(note, file, format);
    this.dialogs.reveal(result.path);
    return result;
  }

  /** Opens the system's print dialog for a note, laid out as its PDF is. */
  public async printNote(id: NoteId): Promise<void> {
    await this.exporter.printNote(await this.noteOf(id));
  }

  private async noteOf(id: NoteId): Promise<Note> {
    const note: Note | undefined = await this.service.getNote(id);
    if (note === undefined) {
      throw new NotesError('There is no such note.');
    }
    return note;
  }

  private async importAppleNotes(): Promise<ImportResult> {
    const result: ImportResult = await this.service.serially(async (): Promise<ImportResult> =>
      this.appleNotes.importAll(),
    );
    this.notifier.changed(undefined);
    return result;
  }

  private async importEvernote(senderId: number): Promise<ImportResult | undefined> {
    const chosen: ReadonlyArray<string> | undefined = await this.dialogs.chooseEvernoteExports(senderId);
    if (chosen === undefined) {
      return undefined;
    }
    const result: ImportResult = await this.service.serially(async (): Promise<ImportResult> =>
      this.evernote.importFiles(chosen),
    );
    this.notifier.changed(undefined);
    return result;
  }

  private async importArchive(archive: string): Promise<ImportResult> {
    const folder: string = await this.files.makeTemporaryFolder(this.scratchFolder, 'notion-');
    try {
      const written: ReadonlyArray<string> = await this.archives.extract(archive, folder);
      // Large Notion exports come as an archive of "Part" archives.
      for (const inner of written.filter((path: string): boolean => path.toLowerCase().endsWith('.zip'))) {
        const path: string = join(folder, ...inner.split('/'));
        await this.archives.extract(
          path,
          join(
            folder,
            ...posix
              .dirname(inner)
              .split('/')
              .filter((part: string): boolean => part !== '.'),
          ),
        );
        await this.files.remove(path);
      }
      const root: string = await this.singleFolderIn(folder);
      return await this.service.serially(async (): Promise<ImportResult> =>
        this.importer.importFolder(root, ImportSource.Notion, 'Notion'),
      );
    } finally {
      await this.files.remove(folder);
    }
  }

  /** Notion's archive usually holds one folder; import from inside it rather than from a wrapper. */
  private async singleFolderIn(folder: string): Promise<string> {
    const entries: ReadonlyArray<FileEntry> = (await this.files.list(folder)).filter(
      (entry: FileEntry): boolean => !entry.name.startsWith('.') && entry.name !== '__MACOSX',
    );
    const only: FileEntry | undefined = entries[0];
    return entries.length === 1 && only?.isDirectory === true ? join(folder, only.name) : folder;
  }
}
