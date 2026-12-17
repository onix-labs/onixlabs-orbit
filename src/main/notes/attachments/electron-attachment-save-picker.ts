import { join } from 'node:path';

import { app, BrowserWindow, dialog, type SaveDialogOptions, type SaveDialogReturnValue, webContents } from 'electron';
import type { WebContents } from 'electron';

import { AttachmentSavePicker } from './attachment-save-picker';

/**
 * {@link AttachmentSavePicker} over Electron's save dialog, starting in the user's Downloads folder.
 */
export class ElectronAttachmentSavePicker extends AttachmentSavePicker {
  public async pick(suggestedName: string, senderId: number): Promise<string | undefined> {
    const options: SaveDialogOptions = { defaultPath: join(app.getPath('downloads'), suggestedName) };
    const contents: WebContents | undefined = webContents.fromId(senderId);
    const window: BrowserWindow | undefined =
      contents === undefined ? undefined : (BrowserWindow.fromWebContents(contents) ?? undefined);
    const answer: SaveDialogReturnValue =
      window === undefined ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    return answer.canceled || answer.filePath === '' ? undefined : answer.filePath;
  }
}
