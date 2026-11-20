import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { BrowserWindow } from 'electron';

import { RendererBroadcaster } from './renderer-broadcaster';

/**
 * {@link RendererBroadcaster} over Electron's windows. Web pages live in views, not windows, so
 * they never receive these events.
 */
export class ElectronRendererBroadcaster extends RendererBroadcaster {
  public broadcast(channel: IpcChannel, payload: unknown): void {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(channel, payload);
      }
    }
  }
}
