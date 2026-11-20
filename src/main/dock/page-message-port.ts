import type { IpcChannel } from '@shared/ipc/ipc-channel';

import type { PageMessageListener } from './page-message-listener';

/**
 * The part of Electron's `ipcMain` that one-way messages from web pages need, so they can be tested
 * without Electron. Orbit's own windows use `IpcRegistry` instead, which only answers them.
 */
export abstract class PageMessagePort {
  public abstract on(channel: IpcChannel, listener: PageMessageListener): void;
}
