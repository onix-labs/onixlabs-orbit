import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';

import type { IpcListener } from './ipc-listener';
import type { PageMessageListener } from './page-message-listener';

/**
 * The part of Electron's `ipcMain` the registry needs, so the registry can be tested without
 * Electron.
 */
export abstract class IpcMainPort {
  public abstract handle(channel: IpcChannel, listener: IpcListener): void;

  /** Listens to one-way messages from web pages' preloads. */
  public abstract listen(channel: PageChannel, listener: PageMessageListener): void;
}
