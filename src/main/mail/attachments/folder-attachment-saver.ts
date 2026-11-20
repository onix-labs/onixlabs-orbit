import { open, type FileHandle } from 'node:fs/promises';
import { extname, join } from 'node:path';

import { AttachmentSaver } from './attachment-saver';
import { safeFileName } from './safe-file-name';

function isAlreadyThere(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EEXIST';
}

/**
 * {@link AttachmentSaver} that writes to a folder (the user's Downloads), never overwriting: a name
 * that is taken becomes `name (1).ext`, `name (2).ext` and so on. Writes asynchronously.
 */
export class FolderAttachmentSaver extends AttachmentSaver {
  public constructor(private readonly folder: () => string) {
    super();
  }

  public async save(fileName: string, bytes: Uint8Array): Promise<string> {
    const safe: string = safeFileName(fileName);
    const extension: string = extname(safe);
    const stem: string = safe.slice(0, safe.length - extension.length);
    for (let attempt: number = 0; attempt < 1000; attempt++) {
      const candidate: string = attempt === 0 ? safe : `${stem} (${String(attempt)})${extension}`;
      let file: FileHandle;
      try {
        file = await open(join(this.folder(), candidate), 'wx');
      } catch (error: unknown) {
        if (isAlreadyThere(error)) {
          continue;
        }
        throw error;
      }
      try {
        await file.writeFile(bytes);
      } finally {
        await file.close();
      }
      return candidate;
    }
    throw new Error('Could not find a free file name in the Downloads folder.');
  }
}
