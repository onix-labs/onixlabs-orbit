/** Hears a message from the main process, as `ipcRenderer.on` passes it. */
export type PageMessageListener = (event: unknown, payload: unknown) => void;
