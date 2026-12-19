// Runs sandboxed in every docked app's page (a website), and in nothing else. It exposes nothing
// to the page: it only replaces the site's notification and badge APIs in the page's own world,
// and passes what they report to the main process, which checks every message again.
import { PageChannel } from '@shared/ipc/page-channel';
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

import type { DockPageOutgoing } from './dock-page/dock-page-outgoing';
import { readDockPageMessage } from './dock-page/read-dock-page-message';
import { wrapPageApis } from './dock-page/wrap-page-apis';
import { reportUserActivation } from './page-activation/report-user-activation';
import { installMediaSession } from './page-media/install-media-session';

// Links to other apps (a meeting link in a chat app, say) follow only from the user's own input.
reportUserActivation();

contextBridge.executeInMainWorld({ func: wrapPageApis });
// The media player in Orbit's title strip: what the app plays, and its play, pause and track buttons.
installMediaSession(ipcRenderer);

window.addEventListener('orbit-dock-page', (event: Event): void => {
  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined;
  const message: DockPageOutgoing | undefined = readDockPageMessage(detail);
  if (message !== undefined) {
    ipcRenderer.send(message.channel, message.payload);
  }
});

ipcRenderer.on(PageChannel.DockPageNotificationClicked, (_event: IpcRendererEvent, id: unknown): void => {
  if (typeof id === 'string') {
    window.dispatchEvent(new CustomEvent<string>('orbit-dock-page-click', { detail: id }));
  }
});
