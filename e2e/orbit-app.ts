import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';

import { OrbitProblems } from './orbit-problems';

// Variables from the shell that would change how Orbit runs under test: VS Code's terminal sets
// ELECTRON_RUN_AS_NODE (Electron would start as plain Node), and the echo AI is only for the tests
// that ask for it.
const droppedVariables: ReadonlyArray<string> = [
  'ELECTRON_RUN_AS_NODE',
  'ORBIT_FAKE_AI',
  'ORBIT_FAKE_AI_FAST_WAKE',
  'ORBIT_FAKE_AI_MESSAGE_TOKENS',
  'ORBIT_FAKE_SCREENS',
  'ORBIT_NEO_DATA_DIR',
  'ORBIT_ICLOUD_CALDAV_URL',
  'ORBIT_USER_DATA_DIR',
  'ORBIT_RECOVERY_ANSWER',
  'ORBIT_SHOW_SETUP',
];

/**
 * A running Orbit, started against its own throwaway data folder. Orbit (unpackaged) keeps
 * everything there: its database, secrets, logs and its Downloads folder, so downloads and saved
 * attachments never reach the user's own.
 */
export class OrbitApp {
  private constructor(
    public readonly application: ElectronApplication,
    public readonly window: Page,
    public readonly dataFolder: string,
    /** What has gone wrong in it since it started, for tests that want none. */
    public readonly problems: OrbitProblems,
  ) {}

  /**
   * @param dataFolder The data folder to reuse, or none for a fresh one.
   * @param env Extra environment, such as `ORBIT_FAKE_AI=1` for the echo AI provider. Only honoured
   * by an unpackaged build, as `ORBIT_USER_DATA_DIR` is.
   */
  public static async launch(
    dataFolder?: string,
    env: Readonly<Record<string, string>> = {},
    switches: ReadonlyArray<string> = [],
  ): Promise<OrbitApp> {
    const folder: string = dataFolder ?? (await mkdtemp(join(tmpdir(), 'orbit-e2e-')));
    const args: Array<string> = [...(process.env['CI'] === undefined ? ['.'] : ['.', '--no-sandbox']), ...switches];
    const inherited: Record<string, string> = {};
    for (const [name, value] of Object.entries(process.env)) {
      if (value !== undefined && !droppedVariables.includes(name)) {
        inherited[name] = value;
      }
    }
    const application: ElectronApplication = await electron.launch({
      args,
      env: { ...inherited, ...env, ORBIT_USER_DATA_DIR: folder },
    });
    const problems: OrbitProblems = new OrbitProblems(application);
    const window: Page = await OrbitApp.mainWindow(application);
    // The title strip, not the side strip: the user can hide the side strip, and Orbit remembers it.
    await window.waitForSelector('[data-testid="title-strip"]');
    return new OrbitApp(application, window, folder, problems);
  }

  /**
   * Orbit's own window. Playwright counts every page as a window, so the first one may be a browser
   * tab, a docked site or a hidden pop-up window rather than the window with the side strip.
   */
  private static async mainWindow(application: ElectronApplication): Promise<Page> {
    const isMain: (page: Page) => boolean = (page: Page): boolean =>
      page.url().startsWith('app://orbit/') && !page.url().includes('/popup');
    const deadline: number = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const found: Page | undefined = application.windows().find(isMain);
      if (found !== undefined) {
        return found;
      }
      await new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 100);
      });
    }
    throw new Error('Orbit’s window never opened.');
  }

  public async close(): Promise<void> {
    await this.application.close();
  }

  public async dispose(): Promise<void> {
    await this.close();
    await rm(this.dataFolder, { recursive: true, force: true });
  }
}
