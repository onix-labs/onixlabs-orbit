import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import type { IpcEventHandler } from './ipc-event-handler';

/**
 * The part of Electron's `ipcRenderer` the preload needs, so the bridge can be tested without
 * Electron.
 */
export interface IpcRendererPort {
  invoke(channel: IpcChannel, payload: unknown): Promise<unknown>;
  on(channel: IpcChannel, handler: IpcEventHandler): Unsubscribe;
}
