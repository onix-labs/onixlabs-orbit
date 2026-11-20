import { mkdir, mkdtemp, open, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import type { Dirent, Stats } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { FileEntry } from './file-entry';
import type { FileStats } from './file-stats';
import { NoteFiles } from './note-files';

/**
 * {@link NoteFiles} over Node's `fs/promises`.
 */
export class NodeNoteFiles extends NoteFiles {
  public async read(path: string): Promise<Uint8Array> {
    return readFile(path);
  }

  public async readText(path: string): Promise<string> {
    return readFile(path, 'utf8');
  }

  public async readRange(path: string, position: number, length: number): Promise<Uint8Array> {
    const handle: FileHandle = await open(path, 'r');
    try {
      const buffer: Buffer = Buffer.alloc(length);
      const { bytesRead }: { bytesRead: number } = await handle.read(buffer, 0, length, position);
      return buffer.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }
  }

  public async write(path: string, data: Uint8Array | string): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  public async makeFolder(path: string): Promise<void> {
    await mkdir(path, { recursive: true });
  }

  public async makeTemporaryFolder(parent: string, prefix: string): Promise<string> {
    await mkdir(parent, { recursive: true });
    return mkdtemp(join(parent, prefix));
  }

  public async list(path: string): Promise<ReadonlyArray<FileEntry>> {
    const entries: ReadonlyArray<Dirent> = await readdir(path, { withFileTypes: true });
    return entries.map((entry: Dirent): FileEntry => ({
      name: entry.name,
      isDirectory: entry.isDirectory(),
      isFile: entry.isFile(),
    }));
  }

  public async stat(path: string): Promise<FileStats | undefined> {
    let stats: Stats;
    try {
      stats = await stat(path);
    } catch {
      return undefined;
    }
    return {
      size: stats.size,
      isDirectory: stats.isDirectory(),
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime,
    };
  }

  public async remove(path: string): Promise<void> {
    await rm(path, { recursive: true, force: true });
  }
}
