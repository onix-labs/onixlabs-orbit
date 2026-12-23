import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { removeLeftoverProfileFolders } from './remove-leftover-profile-folders';

const kept: string = '11111111-2222-3333-4444-555555555555';
const gone: string = '99999999-2222-3333-4444-555555555555';

describe('removeLeftoverProfileFolders', (): void => {
  let folder: string;

  beforeEach(async (): Promise<void> => {
    folder = await mkdtemp(join(tmpdir(), 'orbit-partitions-'));
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  it('removes deleted profiles’ folders and nothing else', async (): Promise<void> => {
    const others: ReadonlyArray<string> = ['browser', `browser-${kept}`, 'dock-chat', 'browser-notes'];
    for (const name of [...others, `browser-${gone}`]) {
      await mkdir(join(folder, name));
    }
    await removeLeftoverProfileFolders(folder, new Set<string>(['default', kept]));
    expect((await readdir(folder)).sort()).toEqual([...others].sort());
  });

  it('does nothing before there are any', async (): Promise<void> => {
    await expect(removeLeftoverProfileFolders(join(folder, 'none'), new Set<string>())).resolves.toBeUndefined();
  });
});
