import { pageMediaCommandContract, pageMediaSessionContract } from '@shared/ipc/contracts/page-media-session-contracts';
import { PageMediaAction } from '@shared/media/page-media-action';
import type { PageMediaCommand } from '@shared/media/page-media-command';
import type { PageMediaSession } from '@shared/media/page-media-session';
import type { ZodSafeParseResult } from 'zod';

import type { PageMessageListener } from './page-message-listener';

/** What the preload needs of Electron's `ipcRenderer` for the media player, so tests can stand in. */
export interface MediaSessionPort {
  on(channel: string, listener: PageMessageListener): void;
  send(channel: string, payload: unknown): void;
}

// Far beyond any report the page's world makes (its artwork is capped well below this).
const maxReportLength: number = 100_000;

/**
 * In the page's isolated world, the other half of `wrapMediaSession`: reads what the page's world
 * reports about its Media Session, checks it (it is the page's own word, so text is cut to length
 * and artwork Orbit won't show is dropped), and passes it to the main process, which checks it
 * again. When the media player asks to play, pause or change track, it asks the page's world to run
 * the page's own handler; when the page set none for play or pause, it plays or pauses the page's
 * `<audio>` and `<video>` elements itself.
 * @param port Electron's `ipcRenderer`.
 * @param token The random token shared with the page's world for this document.
 * @param page The document's window.
 */
export function followMediaSession(port: MediaSessionPort, token: string, page: Window = window): void {
  let current: PageMediaSession | undefined = undefined;
  let lastSent: string = '';
  let lastPlayed: WeakRef<HTMLMediaElement> | undefined = undefined;

  page.addEventListener('orbit-media-session', (event: Event): void => {
    const session: PageMediaSession | undefined = readReport(
      event instanceof CustomEvent ? event.detail : undefined,
      token,
    );
    if (session === undefined) {
      return;
    }
    current = session;
    const sent: string = JSON.stringify(session);
    if (sent !== lastSent) {
      lastSent = sent;
      port.send(pageMediaSessionContract.channel, session);
    }
  });
  page.document.addEventListener(
    'play',
    (event: Event): void => {
      if (event.target instanceof HTMLMediaElement) {
        lastPlayed = new WeakRef<HTMLMediaElement>(event.target);
      }
    },
    { capture: true, passive: true },
  );
  port.on(pageMediaCommandContract.channel, (_event: unknown, payload: unknown): void => {
    const command: ZodSafeParseResult<PageMediaCommand> = pageMediaCommandContract.payload.safeParse(payload);
    if (!command.success) {
      return;
    }
    const action: PageMediaAction = command.data.action;
    if (current !== undefined && answers(current, action)) {
      const detail: string = JSON.stringify({ token, action });
      page.dispatchEvent(new CustomEvent<string>('orbit-media-command', { detail }));
      return;
    }
    playOrPause(page.document, action, lastPlayed?.deref());
  });
}

/**
 * Reads one report from the page's world. Anything not a report carrying the token, of the wrong
 * shape or too long, is dropped.
 * @param detail The event's detail, as the page's world sent it.
 * @param token The token this document's reports carry.
 * @returns Returns the checked report, or `undefined`.
 */
export function readReport(detail: unknown, token: string): PageMediaSession | undefined {
  if (typeof detail !== 'string' || detail.length > maxReportLength) {
    return undefined;
  }
  let message: unknown;
  try {
    message = JSON.parse(detail);
  } catch {
    return undefined;
  }
  if (typeof message !== 'object' || message === null || Array.isArray(message)) {
    return undefined;
  }
  if (Reflect.get(message, 'token') !== token) {
    return undefined;
  }
  const rest: Record<string, unknown> = Object.fromEntries(
    Object.entries(message).filter(([key]: [string, unknown]): boolean => key !== 'token'),
  );
  const checked: ZodSafeParseResult<PageMediaSession> = pageMediaSessionContract.payload.safeParse(rest);
  return checked.success ? checked.data : undefined;
}

function answers(session: PageMediaSession, action: PageMediaAction): boolean {
  switch (action) {
    case PageMediaAction.Play:
      return session.canPlay;
    case PageMediaAction.Pause:
      return session.canPause;
    case PageMediaAction.NextTrack:
      return session.canGoNext;
    case PageMediaAction.PreviousTrack:
      return session.canGoPrevious;
  }
}

// A page without handlers: its own elements, as their controls would. Next and previous have no
// element equivalent, so they do nothing.
function playOrPause(document: Document, action: PageMediaAction, lastPlayed: HTMLMediaElement | undefined): void {
  const elements: ReadonlyArray<HTMLMediaElement> = [...document.querySelectorAll<HTMLMediaElement>('audio, video')];
  if (action === PageMediaAction.Pause) {
    for (const each of elements) {
      if (!each.paused) {
        each.pause();
      }
    }
    if (lastPlayed?.paused === false) {
      lastPlayed.pause();
    }
    return;
  }
  if (action === PageMediaAction.Play) {
    const target: HTMLMediaElement | undefined = lastPlayed ?? elements[0];
    // A page may refuse to play (no source yet); the player has nothing more to say about it.
    target?.play().catch((): void => undefined);
  }
}
