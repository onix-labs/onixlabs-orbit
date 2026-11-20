// Runs sandboxed in every Orbit window. Exposes the typed RendererApi as window.orbit and nothing
// else: no ipcRenderer, no require, no generic invoke.
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

import { createRendererApi } from './create-renderer-api';
import type { IpcEventHandler } from './ipc-event-handler';
import type { IpcRendererPort } from './ipc-renderer-port';

const port: IpcRendererPort = {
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

contextBridge.exposeInMainWorld('orbit', createRendererApi(port));
