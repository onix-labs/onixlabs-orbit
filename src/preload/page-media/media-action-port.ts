import type { PageMessageListener } from './page-message-listener';

/** What the preload needs of Electron's `ipcRenderer`, so tests can stand in for it. */
export interface MediaActionPort {
  on(channel: string, listener: PageMessageListener): void;
}
