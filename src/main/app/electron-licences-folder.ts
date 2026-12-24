import { join } from 'node:path';

import { app, shell } from 'electron';

import { LicencesFolder } from './licences-folder';

/**
 * {@link LicencesFolder} as `scripts/licences.mjs` built it, opened in Finder.
 */
export class ElectronLicencesFolder extends LicencesFolder {
  public async show(): Promise<boolean> {
    const folder: string = app.isPackaged
      ? join(process.resourcesPath, 'licences')
      : join(app.getAppPath(), 'dist', 'licences');
    // `openPath` answers with what went wrong, or nothing.
    return (await shell.openPath(folder)) === '';
  }
}
