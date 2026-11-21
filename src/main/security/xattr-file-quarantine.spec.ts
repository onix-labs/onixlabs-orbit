import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import { XattrFileQuarantine } from './xattr-file-quarantine';

describe('XattrFileQuarantine', (): void => {
  let folder: string;
  let file: string;
  const logger: AppLogger = new AppLogger([], LogLevel.Error);

  beforeEach(async (): Promise<void> => {
    folder = await mkdtemp(join(tmpdir(), 'orbit-quarantine-'));
    file = join(folder, 'setup.pkg');
    await writeFile(file, 'x');
  });

  afterEach(async (): Promise<void> => {
    await rm(folder, { recursive: true, force: true });
  });

  it.runIf(process.platform === 'darwin')('marks the file as downloaded on macOS', async (): Promise<void> => {
    await new XattrFileQuarantine('darwin', logger).mark(file);
    const mark: string = execFileSync('/usr/bin/xattr', ['-p', 'com.apple.quarantine', file], { encoding: 'utf8' });
    expect(mark).toMatch(/^0081;[0-9a-f]+;Orbit;/);
  });

  it('does nothing, and never throws, elsewhere or when the file is gone', async (): Promise<void> => {
    await expect(new XattrFileQuarantine('linux', logger).mark(file)).resolves.toBeUndefined();
    await expect(new XattrFileQuarantine('darwin', logger).mark(join(folder, 'gone'))).resolves.toBeUndefined();
  });
});
