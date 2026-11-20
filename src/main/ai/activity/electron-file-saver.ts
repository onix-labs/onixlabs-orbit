import { writeFile } from 'node:fs/promises';

import { dialog } from 'electron';

import { FileSaver } from './file-saver';

/**
 * {@link FileSaver} over Electron's save dialog.
 */
export class ElectronFileSaver extends FileSaver {
  public async save(suggestedName: string, contents: string): Promise<boolean> {
    const result: Electron.SaveDialogReturnValue = await dialog.showSaveDialog({ defaultPath: suggestedName });
    if (result.canceled || result.filePath === '') {
      return false;
    }
    await writeFile(result.filePath, contents, 'utf8');
    return true;
  }
}
