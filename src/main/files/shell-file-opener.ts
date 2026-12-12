import { shell } from 'electron';

import { FileOpener } from './file-opener';

/**
 * {@link FileOpener} through the system (Launch Services on the Mac), which checks a file marked
 * as downloaded from the internet before it first opens.
 */
export class ShellFileOpener extends FileOpener {
  public async open(path: string): Promise<void> {
    const failure: string = await shell.openPath(path);
    if (failure !== '') {
      throw new Error(failure);
    }
  }
}
