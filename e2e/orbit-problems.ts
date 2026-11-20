import type { ConsoleMessage, ElectronApplication, Page } from '@playwright/test';

/**
 * Everything that went wrong in a running Orbit, from the moment it started: errors in the console
 * of, or uncaught in, any of Orbit's own pages (its windows and pop-ups, not the sites it shows), and
 * errors the main process logged.
 */
export class OrbitProblems {
  private readonly problems: Array<string> = [];

  public constructor(application: ElectronApplication) {
    for (const page of application.windows()) {
      this.watch(page);
    }
    application.on('window', (page: Page): void => {
      this.watch(page);
    });
    for (const stream of [application.process().stdout, application.process().stderr]) {
      stream?.on('data', (data: Buffer): void => {
        for (const line of data.toString().split('\n')) {
          if (/\bERROR\b/.test(line)) {
            this.problems.push(`main: ${line.trim()}`);
          }
        }
      });
    }
  }

  public get seen(): ReadonlyArray<string> {
    return [...this.problems];
  }

  private watch(page: Page): void {
    const isOrbit: () => boolean = (): boolean => page.url() === '' || page.url().startsWith('app://orbit/');
    page.on('console', (message: ConsoleMessage): void => {
      if (message.type() === 'error' && isOrbit()) {
        this.problems.push(`${page.url()}: console: ${message.text()}`);
      }
    });
    page.on('pageerror', (error: Error): void => {
      if (isOrbit()) {
        this.problems.push(`${page.url()}: ${error.message}`);
      }
    });
  }
}
