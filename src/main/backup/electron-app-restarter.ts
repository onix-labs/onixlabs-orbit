import { app } from 'electron';

import { AppRestarter } from './app-restarter';

/**
 * {@link AppRestarter} over Electron's `app`. Under the end-to-end tests (unpackaged, with a test
 * data folder) Orbit only quits: the test starts it again itself, and a second Orbit started
 * behind its back would hold the data folder.
 */
export class ElectronAppRestarter extends AppRestarter {
  public constructor(private readonly isTestRun: boolean) {
    super();
  }

  public restart(): void {
    if (!this.isTestRun) {
      app.relaunch();
    }
    app.quit();
  }
}
