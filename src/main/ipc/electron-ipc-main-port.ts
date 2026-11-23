import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import { ipcMain, type IpcMainEvent, type IpcMainInvokeEvent, type WebFrameMain } from 'electron';

import type { IpcInvocation } from './ipc-invocation';
import type { IpcListener } from './ipc-listener';
import { IpcMainPort } from './ipc-main-port';
import type { PageMessageListener } from './page-message-listener';
import type { PageQuestionListener } from './page-question-listener';

/**
 * {@link IpcMainPort} over Electron's `ipcMain`.
 */
export class ElectronIpcMainPort extends IpcMainPort {
  public handle(channel: IpcChannel, listener: IpcListener): void {
    ipcMain.handle(channel, async (event: IpcMainInvokeEvent, payload: unknown): Promise<unknown> =>
      listener(this.describe(event.sender.id, event.senderFrame), payload),
    );
  }

  public listen(channel: PageChannel, listener: PageMessageListener): void {
    ipcMain.on(channel, (event: IpcMainEvent, payload: unknown): void => {
      const invocation: IpcInvocation = this.describe(event.sender.id, event.senderFrame);
      listener(
        { senderId: invocation.senderId, frameUrl: invocation.senderUrl, isTopFrame: invocation.isTopFrame },
        payload,
      );
    });
  }

  public answer(channel: PageChannel, listener: PageQuestionListener): void {
    ipcMain.on(channel, (event: IpcMainEvent, payload: unknown): void => {
      const invocation: IpcInvocation = this.describe(event.sender.id, event.senderFrame);
      // The page waits (`sendSync`) until the answer is set, however long the user takes; Orbit
      // goes on meanwhile.
      void listener(
        { senderId: invocation.senderId, frameUrl: invocation.senderUrl, isTopFrame: invocation.isTopFrame },
        payload,
      ).then((answer: unknown): void => {
        event.returnValue = answer;
      });
    });
  }

  private describe(senderId: number, frame: WebFrameMain | null): IpcInvocation {
    return {
      senderId,
      senderUrl: frame?.url,
      isTopFrame: frame !== null && frame.parent === null,
    };
  }
}
