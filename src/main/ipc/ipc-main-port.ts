import type { IpcChannel } from '@shared/ipc/ipc-channel';

import type { IpcListener } from './ipc-listener';

/**
 * The part of Electron's `ipcMain` the registry needs, so the registry can be tested without
 * Electron.
 */
export abstract class IpcMainPort {
  public abstract handle(channel: IpcChannel, listener: IpcListener): void;
}
