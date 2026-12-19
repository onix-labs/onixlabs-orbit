import { contextBridge } from 'electron';

import { followMediaSession, type MediaSessionPort } from './follow-media-session';
import { wrapMediaSession } from './wrap-media-session';

/**
 * Lets Orbit's media player read and press the top frame's Media Session: wraps it in the page's
 * own world (see `wrapMediaSession`) and follows it from the preload's (see `followMediaSession`).
 * Embedded frames are left alone: the player speaks for the page, through its top frame.
 * @param port Electron's `ipcRenderer`.
 */
export function installMediaSession(port: MediaSessionPort): void {
  if (window.top !== window) {
    return;
  }
  // `randomUUID` is for secure pages only; `getRandomValues` works on every page.
  const token: string = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte: number): string =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  followMediaSession(port, token);
  contextBridge.executeInMainWorld({ func: wrapMediaSession, args: [token] });
}
