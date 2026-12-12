import { writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { app, BrowserWindow, dialog, type SaveDialogOptions, type SaveDialogReturnValue } from 'electron';

import { CalendarPdfFiles } from './calendar-pdf-files';

/**
 * {@link CalendarPdfFiles} through Electron's save dialog, attached to the focused window as a sheet.
 */
export class ElectronCalendarPdfFiles extends CalendarPdfFiles {
  public async save(suggestedName: string, bytes: Uint8Array): Promise<string | undefined> {
    const options: SaveDialogOptions = {
      title: 'Save as PDF',
      defaultPath: join(app.getPath('documents'), suggestedName),
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    };
    const window: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const result: SaveDialogReturnValue =
      window === null ? await dialog.showSaveDialog(options) : await dialog.showSaveDialog(window, options);
    if (result.canceled || result.filePath === '') {
      return undefined;
    }
    await writeFile(result.filePath, bytes);
    return basename(result.filePath);
  }
}
