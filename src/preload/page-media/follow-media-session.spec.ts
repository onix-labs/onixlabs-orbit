// @vitest-environment jsdom
import { PageChannel } from '@shared/ipc/page-channel';
import { maxMediaTextLength } from '@shared/media/media-text-limits';
import type { PageMediaSession } from '@shared/media/page-media-session';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { followMediaSession, type MediaSessionPort, readReport } from './follow-media-session';
import type { PageMessageListener } from './page-message-listener';

const token: string = 'secret-token';
const commandChannel: string = PageChannel.MediaCommand;

const report: Readonly<Record<string, unknown>> = {
  token,
  title: 'Song',
  artist: 'Band',
  album: 'Album',
  artworkUrl: 'https://cdn.example/cover.png',
  canPlay: true,
  canPause: true,
  canGoNext: true,
  canGoPrevious: false,
};

function titleOf(payload: unknown): unknown {
  return typeof payload === 'object' && payload !== null ? Reflect.get(payload, 'title') : undefined;
}

function detailOf(changes: Readonly<Record<string, unknown>>): string {
  return JSON.stringify({ ...report, ...changes });
}

class FakePort implements MediaSessionPort {
  public readonly sent: Array<{ readonly channel: string; readonly payload: unknown }> = [];
  private listener: PageMessageListener | undefined = undefined;

  public on(channel: string, listener: PageMessageListener): void {
    if (channel === commandChannel) {
      this.listener = listener;
    }
  }

  public send(channel: string, payload: unknown): void {
    this.sent.push({ channel, payload });
  }

  public deliver(payload: unknown): void {
    this.listener?.({}, payload);
  }
}

describe('readReport', (): void => {
  it('reads a report from the page’s world', (): void => {
    expect(readReport(detailOf({}), token)).toEqual({
      title: 'Song',
      artist: 'Band',
      album: 'Album',
      artworkUrl: 'https://cdn.example/cover.png',
      canPlay: true,
      canPause: true,
      canGoNext: true,
      canGoPrevious: false,
    });
  });

  it('cuts long text to length', (): void => {
    const session: PageMediaSession | undefined = readReport(detailOf({ title: 'x'.repeat(5000) }), token);

    expect(session?.title.length).toBe(maxMediaTextLength);
  });

  it('drops artwork Orbit won’t show, and keeps the rest', (): void => {
    for (const artworkUrl of [
      'javascript:alert(1)',
      'http://cdn.example/cover.png',
      'data:image/svg+xml;base64,PHN2Zz4=',
      'data:text/html;base64,PGh0bWw+',
      'file:///etc/passwd',
      `data:image/png;base64,${'A'.repeat(70_000)}`,
      `https://cdn.example/${'a'.repeat(3000)}`,
    ]) {
      expect(readReport(detailOf({ artworkUrl }), token)).toMatchObject({ title: 'Song', artworkUrl: undefined });
    }
    expect(readReport(detailOf({ artworkUrl: 'data:image/png;base64,iVBORw0KGgo=' }), token)?.artworkUrl).toBe(
      'data:image/png;base64,iVBORw0KGgo=',
    );
  });

  it('refuses reports of the wrong shape, without the token, or far too long', (): void => {
    expect(readReport(detailOf({ canPlay: 'yes' }), token)).toBeUndefined();
    expect(readReport(detailOf({ title: 42 }), token)).toBeUndefined();
    expect(readReport(detailOf({ extra: 'field' }), token)).toBeUndefined();
    expect(readReport(detailOf({ token: 'guess' }), token)).toBeUndefined();
    expect(readReport(detailOf({ title: 'x'.repeat(200_000) }), token)).toBeUndefined();
    expect(readReport('not json', token)).toBeUndefined();
    expect(readReport('[1,2]', token)).toBeUndefined();
    expect(readReport({ title: 'object' }, token)).toBeUndefined();
  });
});

describe('followMediaSession', (): void => {
  let port: FakePort;
  let audio: HTMLAudioElement;
  let commands: Array<string>;
  let listening: AbortController;

  afterEach((): void => {
    listening.abort();
  });

  beforeEach((): void => {
    document.body.innerHTML = '<audio></audio>';
    const found: HTMLAudioElement | null = document.querySelector('audio');
    if (found === null) {
      throw new Error('No audio.');
    }
    audio = found;
    port = new FakePort();
    commands = [];
    listening = new AbortController();
    window.addEventListener(
      'orbit-media-command',
      (event: Event): void => {
        commands.push(event instanceof CustomEvent ? String(event.detail) : '');
      },
      { signal: listening.signal },
    );
  });

  function reportFromPage(changes: Readonly<Record<string, unknown>>): void {
    window.dispatchEvent(new CustomEvent<string>('orbit-media-session', { detail: detailOf(changes) }));
  }

  it('passes each new report to the main process once', (): void => {
    followMediaSession(port, token);
    reportFromPage({});
    reportFromPage({});
    reportFromPage({ title: 'Next song' });
    reportFromPage({ token: 'forged' });

    expect(port.sent.map((each: { readonly payload: unknown }): unknown => titleOf(each.payload))).toEqual([
      'Song',
      'Next song',
    ]);
  });

  it('asks the page’s world to run the handlers the page set, and nothing else', (): void => {
    followMediaSession(port, token);
    reportFromPage({});

    port.deliver({ action: 'nexttrack' });
    port.deliver({ action: 'previoustrack' });
    port.deliver({ action: 'eval' });
    port.deliver({ action: 'nexttrack', code: 'alert(1)' });

    expect(commands).toEqual([JSON.stringify({ token, action: 'nexttrack' })]);
  });

  it('pauses the page’s own elements when it set no handlers', (): void => {
    let paused: number = 0;
    Object.defineProperty(audio, 'paused', { configurable: true, get: (): boolean => false });
    audio.pause = (): void => {
      paused += 1;
    };
    followMediaSession(port, token);

    port.deliver({ action: 'pause' });

    expect(paused).toBe(1);
    expect(commands).toEqual([]);
  });
});
