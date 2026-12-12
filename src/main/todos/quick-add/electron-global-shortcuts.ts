import { globalShortcut } from 'electron';

import { GlobalShortcuts } from './global-shortcuts';

/**
 * {@link GlobalShortcuts} through Electron's `globalShortcut`.
 */
export class ElectronGlobalShortcuts extends GlobalShortcuts {
  public register(accelerator: string, run: () => void): boolean {
    try {
      return globalShortcut.register(accelerator, run);
    } catch {
      // Electron throws on a shortcut it can't read rather than answering false.
      return false;
    }
  }

  public unregister(accelerator: string): void {
    globalShortcut.unregister(accelerator);
  }
}
