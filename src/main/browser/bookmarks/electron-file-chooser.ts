import { BrowserWindow, dialog, type OpenDialogReturnValue, type SaveDialogReturnValue } from 'electron';

import { FileChooser } from './file-chooser';

/**
 * {@link FileChooser} over Electron's file dialogs, attached to the window in use.
 */
export class ElectronFileChooser extends FileChooser {
  public async chooseToOpen(
    title: string,
    extensions: ReadonlyArray<string>,
    kind: string = 'Bookmarks',
  ): Promise<string | undefined> {
    const options: Electron.OpenDialogOptions = {
      title,
      properties: ['openFile'],
      filters: [{ name: kind, extensions: [...extensions] }],
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: OpenDialogReturnValue =
      window === null ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? undefined : result.filePaths[0];
  }

  public async chooseFolder(title: string): Promise<string | undefined> {
    const options: Electron.OpenDialogOptions = { title, properties: ['openDirectory', 'showHiddenFiles'] };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: OpenDialogReturnValue =
      window === null ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? undefined : result.filePaths[0];
  }

  public async chooseToSave(
    title: string,
    defaultName: string,
    extensions: ReadonlyArray<string> = ['html'],
    kind: string = 'Bookmarks',
  ): Promise<string | undefined> {
    const options: Electron.SaveDialogOptions = {
      title,
      defaultPath: defaultName,
      filters: [{ name: kind, extensions: [...extensions] }],
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: SaveDialogReturnValue =
      window === null ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    return result.canceled ? undefined : result.filePath;
  }
}
