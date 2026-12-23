import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { _electron as electron, type ElectronApplication, expect, type Page, test } from '@playwright/test';

// Launches the packaged app (release/mac): the app:// pages, the storage thread inside the asar
// archive and the preloads all have to be found where packaging puts them.
test('the packaged app starts, migrates its database and opens mail', async (): Promise<void> => {
  const folder: string = await mkdtemp(join(tmpdir(), 'orbit-packaged-'));
  const executablePath: string = join(process.cwd(), 'release/mac/Orbit.app/Contents/MacOS/Orbit');
  // Electron-based terminals (VS Code, Studio) set ELECTRON_RUN_AS_NODE, which starts Electron as
  // plain Node; the packaged app must never inherit it.
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value !== undefined && name !== 'ELECTRON_RUN_AS_NODE') {
      env[name] = value;
    }
  }
  const application: ElectronApplication = await electron.launch({
    executablePath,
    args: [`--user-data-dir=${folder}`],
    env,
  });
  const lines: Array<string> = [];
  application.process().stdout?.on('data', (data: Buffer): void => {
    lines.push(data.toString());
  });
  application.process().stderr?.on('data', (data: Buffer): void => {
    lines.push(data.toString());
  });
  try {
    let window: Page | undefined = undefined;
    for (let attempt: number = 0; attempt < 40 && window === undefined; attempt++) {
      window = application
        .windows()
        .find((candidate: Page): boolean => /^app:\/\/orbit\/(?!popup)/.test(candidate.url()));
      if (window === undefined) {
        await new Promise<void>((resolve: () => void): void => {
          setTimeout(resolve, 500);
        });
      }
    }
    if (window === undefined) {
      throw new Error(`No Orbit window. Log:\n${lines.join('')}`);
    }
    // A first start opens on the setup wizard.
    await window.getByTestId('setup-skip').click({ timeout: 20_000 });
    await expect(window.getByTestId('side-strip')).toBeVisible({ timeout: 20_000 });
    await window.getByTestId('part-mail').click();
    await expect(window.getByTestId('mail')).toBeVisible();
    console.log('PACKAGED LOG\n' + lines.join(''));
  } finally {
    await application.close();
    await rm(folder, { recursive: true, force: true });
  }
});
