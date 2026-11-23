import type { AttachmentFiller } from './attachment-filler';
import { open, rm, type FileHandle } from 'node:fs/promises';
import { extname, join } from 'node:path';

import type { FileQuarantine } from '../../security/file-quarantine';
import { AttachmentSaver } from './attachment-saver';
import { safeFileName } from './safe-file-name';

function isAlreadyThere(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EEXIST';
}

/**
 * {@link AttachmentSaver} that writes to a folder (the user's Downloads), never overwriting: a name
 * that is taken becomes `name (1).ext`, `name (2).ext` and so on. Writes asynchronously, and marks
 * each file as downloaded from the internet, so macOS checks it before it first opens.
 */
export class FolderAttachmentSaver extends AttachmentSaver {
  public constructor(
    private readonly folder: () => string,
    private readonly quarantine: FileQuarantine,
  ) {
    super();
  }

  public pathOf(fileName: string): string {
    return join(this.folder(), safeFileName(fileName));
  }

  public override async saveStreamed(fileName: string, fill: AttachmentFiller): Promise<string> {
    const [file, name]: readonly [FileHandle, string] = await this.claimName(fileName);
    await this.fillFile(file, join(this.folder(), name), fill);
    return name;
  }

  public override async saveStreamedTo(path: string, fill: AttachmentFiller): Promise<void> {
    // The user chose the place and name in the system's dialog, which already asked about replacing.
    await this.fillFile(await open(path, 'w'), path, fill);
  }

  // Writes the pieces as they come; a file that fails or is cancelled part way is removed, and a
  // finished one is marked as downloaded from the internet.
  private async fillFile(file: FileHandle, path: string, fill: AttachmentFiller): Promise<void> {
    try {
      await fill(async (piece: Uint8Array): Promise<void> => {
        await file.write(piece);
      });
    } catch (error: unknown) {
      await file.close();
      await rm(path, { force: true });
      throw error;
    }
    await file.close();
    await this.quarantine.mark(path);
  }

  // The first free name in the folder, taken at once so two saves never pick the same one.
  private async claimName(fileName: string): Promise<readonly [FileHandle, string]> {
    const safe: string = safeFileName(fileName);
    const extension: string = extname(safe);
    const stem: string = safe.slice(0, safe.length - extension.length);
    for (let attempt: number = 0; attempt < 1000; attempt++) {
      const candidate: string = attempt === 0 ? safe : `${stem} (${String(attempt)})${extension}`;
      try {
        return [await open(join(this.folder(), candidate), 'wx'), candidate];
      } catch (error: unknown) {
        if (!isAlreadyThere(error)) {
          throw error;
        }
      }
    }
    throw new Error('Could not find a free file name in the Downloads folder.');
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
      await this.quarantine.mark(join(this.folder(), candidate));
      return candidate;
    }
    throw new Error('Could not find a free file name in the Downloads folder.');
  }
}
