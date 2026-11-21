import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { FileEntry } from './file-entry';
import { NodeNoteFiles } from './node-note-files';

describe('NodeNoteFiles', (): void => {
  let folder: string;

  beforeEach(async (): Promise<void> => {
    folder = await mkdtemp(join(tmpdir(), 'orbit-note-files-'));
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  // Importing walks the folder through this listing, so a link to a file or folder elsewhere on the
  // computer is never read: it is neither a file nor a folder here.
  it('lists symbolic links as neither files nor folders', async (): Promise<void> => {
    const outside: string = join(folder, 'outside');
    const chosen: string = join(folder, 'chosen');
    await mkdir(outside);
    await mkdir(chosen);
    await writeFile(join(outside, 'secret.png'), 'x');
    await writeFile(join(chosen, 'note.md'), '![](secret.png)');
    await symlink(join(outside, 'secret.png'), join(chosen, 'secret.png'));
    await symlink(outside, join(chosen, 'elsewhere'));
    const entries: ReadonlyArray<FileEntry> = await new NodeNoteFiles().list(chosen);
    const byName: Map<string, FileEntry> = new Map<string, FileEntry>(
      entries.map((entry: FileEntry): [string, FileEntry] => [entry.name, entry]),
    );
    expect(byName.get('note.md')).toMatchObject({ isFile: true, isDirectory: false });
    expect(byName.get('secret.png')).toMatchObject({ isFile: false, isDirectory: false });
    expect(byName.get('elsewhere')).toMatchObject({ isFile: false, isDirectory: false });
  });
});
