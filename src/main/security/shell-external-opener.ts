import { shell } from 'electron';

import { ExternalOpener } from './external-opener';

/**
 * {@link ExternalOpener} over Electron's `shell`. Only ever called after {@link ExternalUrlPolicy}.
 */
export class ShellExternalOpener extends ExternalOpener {
  public async open(url: string): Promise<void> {
    await shell.openExternal(url);
  }
}
