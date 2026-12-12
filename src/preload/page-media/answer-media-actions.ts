import { MediaAction } from '@shared/browser/media-action';
import type { MediaActionRequest } from '@shared/browser/media-action-request';
import { pageMediaActionContract } from '@shared/ipc/contracts/page-media-action-contract';
import type { ZodSafeParseResult } from 'zod';

import type { MediaActionPort } from './media-action-port';

/**
 * In the page's isolated world: remembers the video or sound the user last right-clicked in this
 * document (a real right-click, `isTrusted`, so a page can't point it elsewhere), and does to it
 * what the page menu chose: play, pause, mute, loop, show its controls, or picture-in-picture. The
 * page's own scripts never see this code; they see only the element change, as from its own controls.
 * Picture-in-picture needs the user's recent press, which the right-click itself provides.
 * @param port Electron's `ipcRenderer`.
 * @param page The document's window.
 * @param isTrusted Whether the browser made the event (tests stand in for it).
 */
export function answerMediaActions(
  port: MediaActionPort,
  page: Window = window,
  isTrusted: (event: Event) => boolean = (event: Event): boolean => event.isTrusted,
): void {
  let target: WeakRef<HTMLMediaElement> | undefined = undefined;
  page.addEventListener(
    'contextmenu',
    (event: Event): void => {
      if (!isTrusted(event)) {
        return;
      }
      const media: HTMLMediaElement | undefined = mediaIn(event.composedPath());
      target = media === undefined ? undefined : new WeakRef<HTMLMediaElement>(media);
    },
    { capture: true, passive: true },
  );
  port.on(pageMediaActionContract.channel, (_event: unknown, payload: unknown): void => {
    const request: ZodSafeParseResult<MediaActionRequest> = pageMediaActionContract.payload.safeParse(payload);
    const media: HTMLMediaElement | undefined = target?.deref();
    if (request.success && media?.isConnected === true) {
      act(media, request.data.action, page);
    }
  });
}

function mediaIn(path: ReadonlyArray<EventTarget>): HTMLMediaElement | undefined {
  for (const each of path) {
    if (each instanceof HTMLMediaElement) {
      return each;
    }
  }
  return undefined;
}

function act(media: HTMLMediaElement, action: MediaAction, page: Window): void {
  switch (action) {
    case MediaAction.Play:
      // A page may refuse to play (no source yet); the menu has nothing more to say about it.
      media.play().catch((): void => undefined);
      return;
    case MediaAction.Pause:
      media.pause();
      return;
    case MediaAction.Mute:
    case MediaAction.Unmute:
      media.muted = action === MediaAction.Mute;
      return;
    case MediaAction.LoopOn:
    case MediaAction.LoopOff:
      media.loop = action === MediaAction.LoopOn;
      return;
    case MediaAction.ShowControls:
    case MediaAction.HideControls:
      media.controls = action === MediaAction.ShowControls;
      return;
    case MediaAction.EnterPictureInPicture:
      if (media instanceof HTMLVideoElement) {
        // Refused when the page disables it or the right-click was too long ago.
        media.requestPictureInPicture().catch((): void => undefined);
      }
      return;
    case MediaAction.LeavePictureInPicture:
      if (page.document.pictureInPictureElement === media) {
        page.document.exitPictureInPicture().catch((): void => undefined);
      }
      return;
  }
}
