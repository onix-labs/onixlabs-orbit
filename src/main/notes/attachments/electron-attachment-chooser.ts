import { BrowserWindow, dialog, type OpenDialogOptions, type OpenDialogReturnValue, webContents } from 'electron';
import type { WebContents } from 'electron';

import { AttachmentChooser } from './attachment-chooser';

/**
 * {@link AttachmentChooser} over Electron's open dialog.
 */
export class ElectronAttachmentChooser extends AttachmentChooser {
  public async choose(senderId: number): Promise<ReadonlyArray<string>> {
    const options: OpenDialogOptions = {
      title: 'Attach files',
      buttonLabel: 'Attach',
      properties: ['openFile', 'multiSelections'],
    };
    const contents: WebContents | undefined = webContents.fromId(senderId);
    const window: BrowserWindow | undefined =
      contents === undefined ? undefined : (BrowserWindow.fromWebContents(contents) ?? undefined);
    const result: OpenDialogReturnValue =
      window === undefined ? await dialog.showOpenDialog(options) : await dialog.showOpenDialog(window, options);
    return result.canceled ? [] : result.filePaths;
  }
}
