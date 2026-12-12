import { realpath, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import { net } from 'electron';

import type { LocalFileReader } from './local-file-reader';

/**
 * {@link LocalFileReader} over the disk. Files are read through the default session, which serves
 * `file:` itself, so the browser session's own handler is never asked again.
 */
export class DiskLocalFileReader implements LocalFileReader {
  public async realPath(path: string): Promise<string | undefined> {
    try {
      return await realpath(path);
    } catch {
      return undefined;
    }
  }

  public async isFile(path: string): Promise<boolean> {
    try {
      return (await stat(path)).isFile();
    } catch {
      return false;
    }
  }

  public async read(path: string): Promise<Response> {
    return net.fetch(pathToFileURL(path).toString());
  }
}
