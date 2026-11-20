// The only file with top-level execution in the main process.
import { app } from 'electron';

import { Application } from './app/application';

const application: Application = new Application();
application.start().catch((error: unknown): void => {
  console.error('Orbit could not start.', error);
  app.exit(1);
});
