import { mkdir } from 'node:fs/promises';

import { BrowserWindow, dialog, type OpenDialogOptions, type OpenDialogReturnValue, shell } from 'electron';

import { BackupFolderDialogs } from './backup-folder-dialogs';

/**
 * {@link BackupFolderDialogs} over Electron's `dialog` and `shell`, attached to the focused window.
 */
export class ElectronBackupFolderDialogs extends BackupFolderDialogs {
  public async pick(startIn: string): Promise<string | undefined> {
    const options: OpenDialogOptions = {
      title: 'Choose a backup folder',
      message:
        'Choose a folder on another drive, or in iCloud Drive or Dropbox, so a backup survives this disk failing.',
      defaultPath: startIn,
      buttonLabel: 'Back Up Here',
      properties: ['openDirectory', 'createDirectory'],
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: OpenDialogReturnValue =
      window === null ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? undefined : result.filePaths[0];
  }

  public async show(folder: string): Promise<void> {
    await mkdir(folder, { recursive: true });
    await shell.openPath(folder);
  }
}
