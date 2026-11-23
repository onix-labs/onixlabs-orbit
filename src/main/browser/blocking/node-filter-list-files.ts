import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { FilterListFiles } from './filter-list-files';

/**
 * {@link FilterListFiles} on disk: the shipped copies beside Orbit's code, the fetched ones in the
 * user's data folder. Names are Orbit's own (`easylist`), never a download's.
 */
export class NodeFilterListFiles extends FilterListFiles {
  /**
   * @param shippedFolder Where the shipped copies are.
   * @param fetchedFolder Where fetched copies are kept.
   */
  public constructor(
    private readonly shippedFolder: string,
    private readonly fetchedFolder: string,
  ) {
    super();
  }

  public async readShipped(name: string): Promise<string> {
    return readFile(join(this.shippedFolder, `${name}.txt`), 'utf8');
  }

  public async readFetched(name: string): Promise<{ readonly text: string; readonly keptAt: number } | undefined> {
    const path: string = join(this.fetchedFolder, `${name}.txt`);
    try {
      const [text, info] = await Promise.all([readFile(path, 'utf8'), stat(path)]);
      return { text, keptAt: info.mtimeMs };
    } catch {
      return undefined;
    }
  }

  public async writeFetched(name: string, text: string): Promise<void> {
    await mkdir(this.fetchedFolder, { recursive: true });
    const path: string = join(this.fetchedFolder, `${name}.txt`);
    // Written beside it, then moved into place, so a list is never half written.
    const partial: string = `${path}.partial`;
    await writeFile(partial, text, 'utf8');
    await rename(partial, path);
  }
}
