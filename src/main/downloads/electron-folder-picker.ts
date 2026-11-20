import { BrowserWindow, dialog, type OpenDialogOptions, type OpenDialogReturnValue } from 'electron';

import { FolderPicker } from './folder-picker';

/**
 * {@link FolderPicker} over Electron's `dialog`, attached to the focused window as a sheet.
 */
export class ElectronFolderPicker extends FolderPicker {
  public async pick(startIn: string): Promise<string | undefined> {
    const options: OpenDialogOptions = {
      title: 'Choose a download folder',
      defaultPath: startIn,
      buttonLabel: 'Choose',
      properties: ['openDirectory', 'createDirectory'],
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: OpenDialogReturnValue =
      window === null ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? undefined : result.filePaths[0];
  }
}
