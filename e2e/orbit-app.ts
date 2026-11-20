import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';

/**
 * A running Orbit, started against its own throwaway data folder.
 */
export class OrbitApp {
  private constructor(
    public readonly application: ElectronApplication,
    public readonly window: Page,
    public readonly dataFolder: string,
  ) {}

  public static async launch(dataFolder?: string): Promise<OrbitApp> {
    const folder: string = dataFolder ?? (await mkdtemp(join(tmpdir(), 'orbit-e2e-')));
    const args: Array<string> = process.env['CI'] === undefined ? ['.'] : ['.', '--no-sandbox'];
    const application: ElectronApplication = await electron.launch({
      args,
      env: { ...process.env, ORBIT_USER_DATA_DIR: folder },
    });
    const window: Page = await application.firstWindow();
    await window.waitForSelector('[data-testid="side-strip"]');
    return new OrbitApp(application, window, folder);
  }

  public async close(): Promise<void> {
    await this.application.close();
  }

  public async dispose(): Promise<void> {
    await this.close();
    await rm(this.dataFolder, { recursive: true, force: true });
  }
}
