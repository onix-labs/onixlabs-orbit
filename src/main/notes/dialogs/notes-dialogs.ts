import type { NoteExportFormat } from '@shared/notes/note-export-format';

/**
 * The file dialogs notes need, each shown over the window that asked (by its `webContents` id),
 * and revealing an export in the Finder. Each answers `undefined` when the user cancels.
 */
export abstract class NotesDialogs {
  public abstract chooseImportFolder(senderId: number): Promise<string | undefined>;

  /** A Notion "Markdown & CSV" export: the .zip, or the folder it unzipped to. */
  public abstract chooseNotionExport(senderId: number): Promise<string | undefined>;

  /** One or more Evernote exports (`.enex`). */
  public abstract chooseEvernoteExports(senderId: number): Promise<ReadonlyArray<string> | undefined>;

  public abstract chooseExportFolder(senderId: number): Promise<string | undefined>;

  /** Where to keep the plain-file copy of the notes. */
  public abstract chooseMirrorFolder(senderId: number): Promise<string | undefined>;

  public abstract chooseExportFile(
    senderId: number,
    suggestedName: string,
    format: NoteExportFormat,
  ): Promise<string | undefined>;

  public abstract reveal(path: string): void;
}
