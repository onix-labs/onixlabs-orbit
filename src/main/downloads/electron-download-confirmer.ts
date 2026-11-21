import { BrowserWindow, dialog, type MessageBoxOptions, type MessageBoxReturnValue } from 'electron';

import { DownloadConfirmer } from './download-confirmer';
import type { DownloadPrompt } from './download-prompt';

const cancelButton: number = 0;
const confirmButton: number = 1;

/**
 * {@link DownloadConfirmer} over Electron's `dialog`, attached to the focused window as a sheet.
 * Cancel is the default, so pressing Return never keeps a dangerous file.
 */
export class ElectronDownloadConfirmer extends DownloadConfirmer {
  public async confirm(prompt: DownloadPrompt): Promise<boolean> {
    const options: MessageBoxOptions = {
      type: 'warning',
      message: prompt.message,
      detail: prompt.detail,
      buttons: ['Cancel', prompt.confirmLabel],
      defaultId: cancelButton,
      cancelId: cancelButton,
      noLink: true,
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: MessageBoxReturnValue =
      window === null ? await dialog.showMessageBox(options) : await dialog.showMessageBox(window, options);
    return result.response === confirmButton;
  }
}
