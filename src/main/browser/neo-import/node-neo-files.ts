import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { NeoFiles } from './neo-files';

// Neo's own files are small; anything far larger is not one of them.
const largestFile: number = 64 * 1024 * 1024;

/**
 * {@link NeoFiles} from the file system, opened read-only.
 */
export class NodeNeoFiles extends NeoFiles {
  public async read(folder: string, name: string): Promise<string | undefined> {
    const path: string = join(folder, name);
    try {
      if ((await stat(path)).size > largestFile) {
        return undefined;
      }
      return await readFile(path, { encoding: 'utf8', flag: 'r' });
    } catch {
      return undefined;
    }
  }
}
