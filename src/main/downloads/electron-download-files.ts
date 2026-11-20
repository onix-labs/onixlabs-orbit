import { copyFile, link, readdir, rename, rm, stat } from 'node:fs/promises';
import type { Stats } from 'node:fs';

import { shell } from 'electron';

import { DownloadFiles } from './download-files';
import { DownloadOpenError } from './download-open-error';

/**
 * {@link DownloadFiles} over Node's asynchronous file system and Electron's `shell`.
 */
export class ElectronDownloadFiles extends DownloadFiles {
  public async size(path: string): Promise<number | undefined> {
    try {
      const stats: Stats = await stat(path);
      return stats.isFile() ? stats.size : undefined;
    } catch {
      return undefined;
    }
  }

  public async names(folder: string): Promise<ReadonlyArray<string>> {
    try {
      return await readdir(folder);
    } catch {
      return [];
    }
  }

  public async open(path: string): Promise<void> {
    const failure: string = await shell.openPath(path);
    if (failure !== '') {
      throw new DownloadOpenError(failure);
    }
  }

  public reveal(path: string): void {
    shell.showItemInFolder(path);
  }

  public async keep(path: string, keptPath: string): Promise<boolean> {
    await this.remove(keptPath);
    try {
      await link(path, keptPath);
      return true;
    } catch {
      // Some drives (FAT, exFAT, network shares) have no hard links.
    }
    try {
      await copyFile(path, keptPath);
      return true;
    } catch {
      return false;
    }
  }

  public async move(from: string, to: string): Promise<void> {
    await rename(from, to);
  }

  public async remove(path: string): Promise<void> {
    await rm(path, { force: true });
  }
}
