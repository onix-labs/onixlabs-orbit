import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { IpcRenderer, IpcRendererEvent } from 'electron';

import type { IpcEventHandler } from './ipc-event-handler';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Wraps Electron's `ipcRenderer` as an {@link IpcRendererPort}, for the preloads of Orbit's own
 * windows.
 * @param ipcRenderer Electron's `ipcRenderer`.
 * @returns Returns the port.
 */
export function createIpcRendererPort(ipcRenderer: IpcRenderer): IpcRendererPort {
  return {
    invoke: async (channel: IpcChannel, payload: unknown): Promise<unknown> => ipcRenderer.invoke(channel, payload),
    on: (channel: IpcChannel, handler: IpcEventHandler): Unsubscribe => {
      const listener: (event: IpcRendererEvent, payload: unknown) => void = (
        _event: IpcRendererEvent,
        payload: unknown,
      ): void => {
        handler(payload);
      };
      ipcRenderer.on(channel, listener);
      return (): void => {
        ipcRenderer.removeListener(channel, listener);
      };
    },
  };
}
