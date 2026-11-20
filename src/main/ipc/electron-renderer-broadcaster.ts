import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { BrowserWindow, type WebContents, webContents } from 'electron';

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

  public sendTo(webContentsId: number, channel: IpcChannel, payload: unknown): void {
    const contents: WebContents | undefined = webContents.fromId(webContentsId);
    if (contents !== undefined && !contents.isDestroyed()) {
      contents.send(channel, payload);
    }
  }
}
