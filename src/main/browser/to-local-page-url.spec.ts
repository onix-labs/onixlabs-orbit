import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { toLocalPageUrl } from './to-local-page-url';

describe('toLocalPageUrl', (): void => {
  let folder: string;

  beforeEach(async (): Promise<void> => {
    // The real path: on a Mac the temporary folder is itself behind a link.
    folder = await realpath(await mkdtemp(join(tmpdir(), 'orbit-local-page-')));
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  it('gives the file’s address, with odd characters in its name kept as part of the name', async (): Promise<void> => {
    const page: string = join(folder, 'My page #1?.html');
    await writeFile(page, '<title>Mine</title>');

    const url: string | undefined = await toLocalPageUrl(page);

    expect(url).toBe(pathToFileURL(page).href);
    expect(url).not.toContain('#1');
    expect(url).not.toContain('?');
  });

  it('opens the page a link points to, where it really is', async (): Promise<void> => {
    const page: string = join(folder, 'real.htm');
    await writeFile(page, '<title>Real</title>');
    const link: string = join(folder, 'link.html');
    await symlink(page, link);

    expect(await toLocalPageUrl(link)).toBe(pathToFileURL(page).href);
  });

  it('refuses a page-named link to another kind of file', async (): Promise<void> => {
    const secret: string = join(folder, 'secret.txt');
    await writeFile(secret, 'secret');
    const link: string = join(folder, 'innocent.html');
    await symlink(secret, link);

    expect(await toLocalPageUrl(link)).toBeUndefined();
  });

  it('refuses a folder named like a page, a missing file and another kind of file', async (): Promise<void> => {
    const pageFolder: string = join(folder, 'site.html');
    await mkdir(pageFolder);
    const script: string = join(folder, 'run.command');
    await writeFile(script, 'echo hi');

    expect(await toLocalPageUrl(pageFolder)).toBeUndefined();
    expect(await toLocalPageUrl(join(folder, 'missing.html'))).toBeUndefined();
    expect(await toLocalPageUrl(script)).toBeUndefined();
  });

  it('refuses paths that are not whole ones, or that carry odd characters', async (): Promise<void> => {
    for (const path of [
      '../../../../etc/passwd',
      'page.html',
      `${folder}/page.html\u0000.png`,
      '/etc/passwd%00.html',
      '\\\\attacker.example\\share\\page.html',
      '',
    ]) {
      expect(await toLocalPageUrl(path)).toBeUndefined();
    }
  });
});
