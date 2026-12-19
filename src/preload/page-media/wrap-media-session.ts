/**
 * Runs in the page's own world, before its scripts, through `contextBridge.executeInMainWorld`. It
 * is serialised, so it must not use anything from outside itself. Electron offers no way to read a
 * page's Media Session, so this watches it for Orbit's media player:
 *
 * - `navigator.mediaSession.setActionHandler` is wrapped, to remember which of play, pause, next
 *   and previous track the page answers. The handlers stay here, in this closure; only whether
 *   each is set leaves it.
 * - `navigator.mediaSession.metadata` is wrapped, to notice a new track.
 *
 * Each report is an `orbit-media-session` event whose detail is JSON of plain text and booleans
 * (only primitive values cross safely between the worlds), carrying the token the preload chose.
 * The preload asks for an action with an `orbit-media-command` event, which runs the page's own
 * handler, never anything the message carries. The page can see and forge both: the worst it can do
 * is mislabel its own track or press its own buttons, and the preload and main process check every
 * report again.
 * @param token The preload's random token, which marks its messages and the page's reports.
 */
export function wrapMediaSession(token: string): void {
  if (!('mediaSession' in navigator)) {
    return;
  }
  const session: MediaSession = navigator.mediaSession;
  const watched: ReadonlyArray<MediaSessionAction> = ['play', 'pause', 'nexttrack', 'previoustrack'];
  const handlers: Map<MediaSessionAction, MediaSessionActionHandler> = new Map<
    MediaSessionAction,
    MediaSessionActionHandler
  >();
  const setActionHandler: MediaSession['setActionHandler'] = session.setActionHandler.bind(session);
  const prototype: unknown = Object.getPrototypeOf(session);
  let isPending: boolean = false;

  const text: (value: unknown) => string = (value: unknown): string =>
    typeof value === 'string' ? value.slice(0, 1000) : '';
  const send: () => void = (): void => {
    isPending = false;
    const current: MediaMetadata | null = session.metadata;
    const artwork: ReadonlyArray<MediaImage> = current?.artwork ?? [];
    // The last picture is usually the largest; the preload and Orbit decide whether to show it.
    const picture: MediaImage | undefined = artwork.length > 0 ? artwork[artwork.length - 1] : undefined;
    const source: unknown = picture?.src;
    const detail: string = JSON.stringify({
      token,
      title: text(current?.title),
      artist: text(current?.artist),
      album: text(current?.album),
      // Longer than any artwork Orbit shows: left out rather than cut.
      artworkUrl: typeof source === 'string' && source.length > 0 && source.length <= 70_000 ? source : undefined,
      canPlay: handlers.has('play'),
      canPause: handlers.has('pause'),
      canGoNext: handlers.has('nexttrack'),
      canGoPrevious: handlers.has('previoustrack'),
    });
    window.dispatchEvent(new CustomEvent<string>('orbit-media-session', { detail }));
  };
  // Pages set several handlers at once; one report follows them all.
  const report: () => void = (): void => {
    if (!isPending) {
      isPending = true;
      setTimeout(send, 0);
    }
  };

  session.setActionHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null): void => {
    setActionHandler(action, handler);
    if (watched.includes(action)) {
      if (typeof handler === 'function') {
        handlers.set(action, handler);
      } else {
        handlers.delete(action);
      }
      report();
    }
  };
  // The track is the session's own `metadata`, read and written through the browser's accessor.
  if (typeof prototype === 'object' && prototype !== null && Reflect.has(prototype, 'metadata')) {
    Object.defineProperty(session, 'metadata', {
      configurable: true,
      enumerable: true,
      get: (): unknown => Reflect.get(prototype, 'metadata', session),
      set: (value: unknown): void => {
        Reflect.set(prototype, 'metadata', value, session);
        report();
      },
    });
  }
  // A page may change its track's fields in place; it plays (again) when it does.
  document.addEventListener('play', report, { capture: true, passive: true });
  document.addEventListener('playing', report, { capture: true, passive: true });

  window.addEventListener('orbit-media-command', (event: Event): void => {
    const detail: unknown = event instanceof CustomEvent ? event.detail : undefined;
    if (typeof detail !== 'string' || detail.length > 200) {
      return;
    }
    let message: unknown;
    try {
      message = JSON.parse(detail);
    } catch {
      return;
    }
    if (typeof message !== 'object' || message === null || Reflect.get(message, 'token') !== token) {
      return;
    }
    const asked: unknown = Reflect.get(message, 'action');
    const action: MediaSessionAction | undefined = watched.find((each: MediaSessionAction): boolean => each === asked);
    const handler: MediaSessionActionHandler | undefined = action === undefined ? undefined : handlers.get(action);
    if (action !== undefined && handler !== undefined) {
      try {
        handler({ action });
      } catch {
        // The page's own handler failed; it is the page's to report.
      }
    }
  });
}
