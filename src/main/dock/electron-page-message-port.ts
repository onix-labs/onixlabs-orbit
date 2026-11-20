import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { ipcMain, type IpcMainEvent } from 'electron';

import type { PageMessageListener } from './page-message-listener';
import { PageMessagePort } from './page-message-port';

/**
 * {@link PageMessagePort} over Electron's `ipcMain`.
 */
export class ElectronPageMessagePort extends PageMessagePort {
  public on(channel: IpcChannel, listener: PageMessageListener): void {
    ipcMain.on(channel, (event: IpcMainEvent, payload: unknown): void => {
      listener({
        senderId: event.sender.id,
        isTopFrame: event.senderFrame !== null && event.senderFrame.parent === null,
        payload,
      });
    });
  }
}
