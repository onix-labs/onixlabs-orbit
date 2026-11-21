import { writeFile } from 'node:fs/promises';

import { BrowserWindow, dialog, type SaveDialogOptions } from 'electron';

import { FileSaver } from './file-saver';

/**
 * {@link FileSaver} over Electron's save dialog, attached to the focused window as a sheet.
 */
export class ElectronFileSaver extends FileSaver {
  public async save(suggestedName: string, contents: string): Promise<boolean> {
    const options: SaveDialogOptions = { defaultPath: suggestedName };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: Electron.SaveDialogReturnValue =
      window === null ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    if (result.canceled || result.filePath === '') {
      return false;
    }
    await writeFile(result.filePath, contents, 'utf8');
    return true;
  }
}
