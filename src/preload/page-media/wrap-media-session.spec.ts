// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { wrapMediaSession } from './wrap-media-session';

class FakeMediaSession {
  public readonly set: Array<string> = [];
  private stored: unknown = null;

  public get metadata(): unknown {
    return this.stored;
  }

  public set metadata(value: unknown) {
    this.stored = value;
  }

  public setActionHandler(action: string, _handler: unknown): void {
    this.set.push(action);
  }
}

const token: string = 'secret-token';

describe('wrapMediaSession', (): void => {
  let session: FakeMediaSession;
  let reports: Array<Record<string, unknown>>;
  let listening: AbortController;

  beforeEach((): void => {
    vi.useFakeTimers();
    session = new FakeMediaSession();
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: session });
    reports = [];
    listening = new AbortController();
    window.addEventListener(
      'orbit-media-session',
      (event: Event): void => {
        reports.push(JSON.parse(String((event as CustomEvent<string>).detail)) as Record<string, unknown>);
      },
      { signal: listening.signal },
    );
  });

  afterEach((): void => {
    listening.abort();
    vi.useRealTimers();
  });

  function command(detail: unknown): void {
    window.dispatchEvent(new CustomEvent<unknown>('orbit-media-command', { detail }));
  }

  it('reports the track and which buttons the page answers, as plain data, once per burst', (): void => {
    wrapMediaSession(token);
    const mediaSession: MediaSession = navigator.mediaSession;
    mediaSession.setActionHandler('nexttrack', (): void => undefined);
    mediaSession.setActionHandler('play', (): void => undefined);
    mediaSession.setActionHandler('seekto', (): void => undefined);
    (mediaSession as unknown as { metadata: unknown }).metadata = {
      title: 'Song',
      artist: 'Band',
      album: 7,
      artwork: [{ src: 'https://cdn.example/small.png' }, { src: 'https://cdn.example/large.png' }],
    };
    vi.runAllTimers();

    expect(session.set).toEqual(['nexttrack', 'play', 'seekto']);
    expect(reports).toEqual([
      {
        token,
        title: 'Song',
        artist: 'Band',
        album: '',
        artworkUrl: 'https://cdn.example/large.png',
        canPlay: true,
        canPause: false,
        canGoNext: true,
        canGoPrevious: false,
      },
    ]);
  });

  it('runs the page’s own handler when the preload asks with its token, and only then', (): void => {
    wrapMediaSession(token);
    const handler: () => void = vi.fn<() => void>();
    navigator.mediaSession.setActionHandler('nexttrack', handler);

    command(JSON.stringify({ token: 'guess', action: 'nexttrack' }));
    command(JSON.stringify({ token, action: 'seekto' }));
    command({ token, action: 'nexttrack' });
    command(JSON.stringify({ token, action: 'nexttrack' }));

    expect(handler).toHaveBeenCalledTimes(1);

    navigator.mediaSession.setActionHandler('nexttrack', null);
    command(JSON.stringify({ token, action: 'nexttrack' }));

    expect(handler).toHaveBeenCalledTimes(1);
  });
});
