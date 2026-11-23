import { app } from 'electron';

import { DefaultApps } from './default-apps';

/**
 * {@link DefaultApps} through Electron. The packaged app declares the schemes it takes (see
 * `electron-builder.yml`); without that, macOS won't make it the default.
 */
export class ElectronDefaultApps extends DefaultApps {
  public isDefaultFor(scheme: string): boolean {
    return app.isDefaultProtocolClient(scheme);
  }

  public makeDefaultFor(scheme: string): boolean {
    return app.setAsDefaultProtocolClient(scheme);
  }
}
