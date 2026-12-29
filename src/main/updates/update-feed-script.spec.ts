import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { GitHubUpdateSource } from './github-update-source';

const script: string = resolve('scripts/update-feed.mjs');
const version: string = z
  .object({ version: z.string() })
  .parse(JSON.parse(readFileSync(resolve('package.json'), 'utf8'))).version;

describe('scripts/update-feed.mjs', (): void => {
  let folder: string;

  beforeEach((): void => {
    folder = mkdtempSync(join(tmpdir(), 'orbit-feed-'));
  });

  afterEach((): void => {
    rmSync(folder, { recursive: true, force: true });
  });

  function run(): void {
    execFileSync(process.execPath, [script, folder], { stdio: 'pipe' });
  }

  it('writes a feed that Orbit accepts', async (): Promise<void> => {
    writeFileSync(join(folder, `orbit-${version}-mac-universal.zip`), '');
    run();
    const feed: string = readFileSync(join(folder, 'update-mac.json'), 'utf8');
    const source: GitHubUpdateSource = new GitHubUpdateSource(async (): Promise<Response> =>
      Promise.resolve(new Response(feed)),
    );
    await expect(source.newest()).resolves.toMatchObject({ version });
  });

  it('fails when the zip is missing, or of another version', (): void => {
    expect(run).toThrow();
    writeFileSync(join(folder, 'orbit-9.9.9-mac-universal.zip'), '');
    expect(run).toThrow();
  });
});
