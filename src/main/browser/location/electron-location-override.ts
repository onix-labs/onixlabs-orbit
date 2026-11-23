import { type WebContents, webContents } from 'electron';

import type { Position } from './location-provider';
import { LocationOverride } from './location-supply';

/**
 * {@link LocationOverride} through Chromium's own geolocation override (the DevTools protocol, over
 * Electron's `debugger`), so the page's `navigator.geolocation` answers with the Mac's position, in
 * its frames too. Only the page the user allowed gets it; nothing is added to the page's scripts.
 */
export class ElectronLocationOverride extends LocationOverride {
  public async apply(contentsId: number, position: Position): Promise<boolean> {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return false;
    }
    try {
      if (!contents.debugger.isAttached()) {
        contents.debugger.attach('1.3');
      }
      await contents.debugger.sendCommand('Emulation.setGeolocationOverride', {
        latitude: position.latitude,
        longitude: position.longitude,
        accuracy: position.accuracy,
      });
      return true;
    } catch {
      // The developer tools are open on the page, or it went away.
      return false;
    }
  }
}
