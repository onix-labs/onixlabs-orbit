// Runs sandboxed in each pop-up window. Exposes only the pop-up API, as window.orbitPopup: a pop-up
// can say what size it rendered at and what the user chose, and nothing else.
import { contextBridge, ipcRenderer } from 'electron';

import { createIpcRendererPort } from './create-ipc-renderer-port';
import { createPopupApi } from './create-popup-api';

contextBridge.exposeInMainWorld('orbitPopup', createPopupApi(createIpcRendererPort(ipcRenderer)));
