import { app, shell } from 'electron';

import { AppLauncher } from './app-launcher';

/**
 * {@link AppLauncher} over the system's own link handlers, through Electron.
 */
export class ElectronAppLauncher extends AppLauncher {
  public appNameFor(url: string): string | undefined {
    const name: string = app.getApplicationNameForProtocol(url).trim();
    // macOS may answer with the app's file name.
    return name === '' ? undefined : name.replace(/\.app$/i, '');
  }

  public async open(url: string): Promise<void> {
    await shell.openExternal(url, { activate: true });
  }
}
