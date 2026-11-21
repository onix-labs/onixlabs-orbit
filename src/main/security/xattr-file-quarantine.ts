import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import type { AppLogger } from '../logging/app-logger';
import { FileQuarantine } from './file-quarantine';

const run: (file: string, args: ReadonlyArray<string>) => Promise<unknown> = promisify(execFile);

/**
 * {@link FileQuarantine} through macOS's `xattr` tool. Files Orbit writes itself don't get the mark
 * Chromium gives its downloads, so it is added here. Elsewhere it does nothing.
 */
export class XattrFileQuarantine extends FileQuarantine {
  public constructor(
    private readonly platform: NodeJS.Platform,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async mark(path: string): Promise<void> {
    if (this.platform !== 'darwin') {
      return;
    }
    // 0081: downloaded by a quarantine-aware app, not yet approved by the user.
    const seconds: string = Math.floor(Date.now() / 1000).toString(16);
    try {
      await run('/usr/bin/xattr', ['-w', 'com.apple.quarantine', `0081;${seconds};Orbit;`, path]);
    } catch (error: unknown) {
      this.logger.warn('security', 'Could not mark a saved file as downloaded.', error);
    }
  }
}
