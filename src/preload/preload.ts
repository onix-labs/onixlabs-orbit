// Runs sandboxed in every Orbit window. Exposes the typed RendererApi as window.orbit and nothing
// else: no ipcRenderer, no require, no generic invoke.
import { contextBridge, ipcRenderer } from 'electron';

import { createIpcRendererPort } from './create-ipc-renderer-port';
import { createRendererApi } from './create-renderer-api';

contextBridge.exposeInMainWorld('orbit', createRendererApi(createIpcRendererPort(ipcRenderer)));
