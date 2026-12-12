import {
  BrowserWindow,
  dialog,
  type OpenDialogOptions,
  type OpenDialogReturnValue,
  shell,
  webContents,
} from 'electron';
import type { FileFilter, SaveDialogReturnValue, WebContents } from 'electron';

import { NoteExportFormat } from '@shared/notes/note-export-format';

import { NotesDialogs } from './notes-dialogs';

/**
 * {@link NotesDialogs} over Electron's `dialog` and `shell`.
 */
export class ElectronNotesDialogs extends NotesDialogs {
  public async chooseImportFolder(senderId: number): Promise<string | undefined> {
    return this.open(senderId, {
      title: 'Import notes',
      buttonLabel: 'Import',
      message: 'Choose a folder of Markdown, text or HTML files. Its folders become notebooks.',
      properties: ['openDirectory'],
    });
  }

  public async chooseNotionExport(senderId: number): Promise<string | undefined> {
    return this.open(senderId, {
      title: 'Import from Notion',
      buttonLabel: 'Import',
      message: 'Choose the .zip Notion sent ("Markdown & CSV" export), or the folder it unzipped to.',
      // macOS lets one dialog choose a file or a folder; elsewhere this chooses the .zip.
      properties: process.platform === 'darwin' ? ['openFile', 'openDirectory'] : ['openFile'],
      filters: [{ name: 'Notion export', extensions: ['zip'] }],
    });
  }

  public async chooseEvernoteExports(senderId: number): Promise<ReadonlyArray<string> | undefined> {
    const options: OpenDialogOptions = {
      title: 'Import from Evernote',
      buttonLabel: 'Import',
      message: 'Choose one or more .enex files exported from Evernote. Each becomes a notebook.',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Evernote export', extensions: ['enex'] }],
    };
    const window: BrowserWindow | undefined = this.windowOf(senderId);
    const result: OpenDialogReturnValue =
      window === undefined ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled || result.filePaths.length === 0 ? undefined : result.filePaths;
  }

  public async chooseExportFolder(senderId: number): Promise<string | undefined> {
    return this.open(senderId, {
      title: 'Export notes',
      buttonLabel: 'Export here',
      message: 'Choose where to put the exported notes. They go in a new folder inside it.',
      properties: ['openDirectory', 'createDirectory'],
    });
  }

  public async chooseMirrorFolder(senderId: number): Promise<string | undefined> {
    return this.open(senderId, {
      title: 'Keep notes as plain files',
      buttonLabel: 'Keep Them Here',
      message:
        'Choose a folder, such as one in iCloud Drive or Dropbox. Orbit keeps an “Orbit Notes” folder of Markdown files inside it.',
      properties: ['openDirectory', 'createDirectory'],
    });
  }

  public async chooseExportFile(
    senderId: number,
    suggestedName: string,
    format: NoteExportFormat,
  ): Promise<string | undefined> {
    const filter: FileFilter = this.filterFor(format);
    const options: Electron.SaveDialogOptions = {
      title: format === NoteExportFormat.Pdf ? 'Save note as PDF' : 'Export note',
      defaultPath: `${suggestedName}.${filter.extensions[0] ?? 'md'}`,
      filters: [filter],
    };
    const window: BrowserWindow | undefined = this.windowOf(senderId);
    const result: SaveDialogReturnValue =
      window === undefined ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    return result.canceled || result.filePath === '' ? undefined : result.filePath;
  }

  public reveal(path: string): void {
    shell.showItemInFolder(path);
  }

  private filterFor(format: NoteExportFormat): FileFilter {
    switch (format) {
      case NoteExportFormat.Html:
        return { name: 'Web page', extensions: ['html'] };
      case NoteExportFormat.Pdf:
        return { name: 'PDF', extensions: ['pdf'] };
      case NoteExportFormat.Markdown:
        return { name: 'Markdown', extensions: ['md'] };
    }
  }

  private async open(senderId: number, options: OpenDialogOptions): Promise<string | undefined> {
    const window: BrowserWindow | undefined = this.windowOf(senderId);
    const result: OpenDialogReturnValue =
      window === undefined ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? undefined : result.filePaths[0];
  }

  private windowOf(senderId: number): BrowserWindow | undefined {
    const contents: WebContents | undefined = webContents.fromId(senderId);
    return contents === undefined ? undefined : (BrowserWindow.fromWebContents(contents) ?? undefined);
  }
}
