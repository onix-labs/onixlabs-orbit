import type { IpcChannel } from '@shared/ipc/ipc-channel';
import { ipcMain, type IpcMainInvokeEvent, type WebFrameMain } from 'electron';

import type { IpcInvocation } from './ipc-invocation';
import type { IpcListener } from './ipc-listener';
import { IpcMainPort } from './ipc-main-port';

/**
 * {@link IpcMainPort} over Electron's `ipcMain`.
 */
export class ElectronIpcMainPort extends IpcMainPort {
  public handle(channel: IpcChannel, listener: IpcListener): void {
    ipcMain.handle(channel, async (event: IpcMainInvokeEvent, payload: unknown): Promise<unknown> =>
      listener(this.describe(event), payload),
    );
  }

  private describe(event: IpcMainInvokeEvent): IpcInvocation {
    const frame: WebFrameMain | null = event.senderFrame;
    return {
      senderId: event.sender.id,
      senderUrl: frame?.url,
      isTopFrame: frame !== null && frame.parent === null,
    };
  }
}
