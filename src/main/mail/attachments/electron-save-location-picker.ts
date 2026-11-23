import { BrowserWindow, dialog, type SaveDialogReturnValue, webContents, type WebContents } from 'electron';
import { join } from 'node:path';

import { SaveLocationPicker } from './save-location-picker';

/**
 * {@link SaveLocationPicker} through Electron's save dialog, over the window that asked, starting in
 * the user's Downloads folder.
 */
export class ElectronSaveLocationPicker extends SaveLocationPicker {
  public constructor(private readonly downloads: () => string) {
    super();
  }

  public async pick(suggestedName: string, senderId: number): Promise<string | undefined> {
    const sender: WebContents | undefined = webContents.fromId(senderId);
    const window: BrowserWindow | null = sender === undefined ? null : BrowserWindow.fromWebContents(sender);
    const options: Electron.SaveDialogOptions = { defaultPath: join(this.downloads(), suggestedName) };
    const answer: SaveDialogReturnValue =
      window === null ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    return answer.canceled || answer.filePath === '' ? undefined : answer.filePath;
  }
}
