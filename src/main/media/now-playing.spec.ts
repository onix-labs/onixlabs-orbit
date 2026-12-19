import { NowPlayingCommand } from '@shared/media/now-playing-command';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import type { NowPlayingTrack } from '@shared/media/now-playing-track';
import { PageMediaAction } from '@shared/media/page-media-action';
import type { PageMediaSession } from '@shared/media/page-media-session';
import { beforeEach, describe, expect, it } from 'vitest';

import { NowPlaying } from './now-playing';
import { NowPlayingControls } from './now-playing-controls';

class FakeControls extends NowPlayingControls {
  public readonly sent: Array<PageMediaAction> = [];
  public readonly shownIn: Array<number> = [];
  public muted: boolean = false;

  public send(action: PageMediaAction): void {
    this.sent.push(action);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(isMuted: boolean): void {
    this.muted = isMuted;
  }

  public show(windowId: number): void {
    this.shownIn.push(windowId);
  }
}

const session: PageMediaSession = {
  title: 'Song',
  artist: 'Band',
  album: '',
  artworkUrl: undefined,
  canPlay: true,
  canPause: true,
  canGoNext: true,
  canGoPrevious: false,
};

const window1: number = 1;
const window2: number = 2;

describe('NowPlaying', (): void => {
  let media: NowPlaying;
  let tab: FakeControls;
  let app: FakeControls;
  let changes: number;

  beforeEach((): void => {
    media = new NowPlaying();
    tab = new FakeControls();
    app = new FakeControls();
    changes = 0;
    media.onChanged((): void => {
      changes += 1;
    });
    media.register({ contentsId: 10, kind: NowPlayingSourceKind.Tab, privateWindowId: undefined, controls: tab });
    media.register({ contentsId: 20, kind: NowPlayingSourceKind.App, privateWindowId: undefined, controls: app });
    media.navigated(10, 'https://music.example/album');
    media.titled(10, 'Album page');
    media.navigated(20, 'https://suno.example/');
    media.titled(20, 'Suno');
  });

  function track(windowId: number = window1): NowPlayingTrack | undefined {
    return media.stateFor(windowId).track;
  }

  it('shows nothing until a page plays, then the page title', (): void => {
    expect(track()).toBeUndefined();
    expect(changes).toBe(0);

    media.started(10);

    expect(track()).toEqual({
      kind: NowPlayingSourceKind.Tab,
      title: 'Album page',
      artist: '',
      artworkUrl: undefined,
      iconUrl: undefined,
      isPlaying: true,
      isMuted: false,
      canGoNext: false,
      canGoPrevious: false,
    });
    expect(changes).toBe(1);
  });

  it('shows the track the page names, and which buttons it answers', (): void => {
    media.started(10);
    media.described(10, session);

    expect(track()).toMatchObject({ title: 'Song', artist: 'Band', canGoNext: true, canGoPrevious: false });
  });

  it('shows the page’s icon, refuses one it may not show, and forgets it on another document', (): void => {
    media.started(10);
    media.iconed(10, 'https://music.example/icon.png');

    expect(track()?.iconUrl).toBe('https://music.example/icon.png');

    media.iconed(10, 'javascript:alert(1)');

    expect(track()?.iconUrl).toBeUndefined();

    media.iconed(10, 'https://music.example/icon.png');
    media.navigated(10, 'https://music.example/other');

    expect(track()?.iconUrl).toBeUndefined();
  });

  it('chooses the page that most recently started playing', (): void => {
    media.started(10);
    media.started(20);

    expect(track()?.kind).toBe(NowPlayingSourceKind.App);

    media.started(10);

    expect(track()?.kind).toBe(NowPlayingSourceKind.Tab);
  });

  it('keeps a paused page, to play again', (): void => {
    media.started(10);
    media.paused(10);

    expect(track()?.isPlaying).toBe(false);

    media.run(window1, NowPlayingCommand.Toggle);

    expect(tab.sent).toEqual([PageMediaAction.Play]);

    media.started(10);
    media.run(window1, NowPlayingCommand.Toggle);

    expect(tab.sent).toEqual([PageMediaAction.Play, PageMediaAction.Pause]);
  });

  it('falls back to the page playing before, once the latest one closes', (): void => {
    media.started(20);
    media.started(10);

    media.closed(10);

    expect(track()?.kind).toBe(NowPlayingSourceKind.App);

    media.closed(20);

    expect(track()).toBeUndefined();
  });

  it('drops a page that goes to another site, but not one that stays on its site', (): void => {
    media.started(10);
    media.described(10, session);

    media.navigated(10, 'https://music.example/other');

    expect(track()).toMatchObject({ title: 'Album page', canGoNext: false });

    media.navigated(10, 'https://elsewhere.example/');

    expect(track()).toBeUndefined();
  });

  it('shows a private window’s page in that window alone', (): void => {
    const hidden: FakeControls = new FakeControls();
    media.register({ contentsId: 30, kind: NowPlayingSourceKind.Tab, privateWindowId: window2, controls: hidden });
    media.navigated(30, 'https://secret.example/');
    media.started(20);
    media.started(30);

    expect(track(window2)?.title).toBe('secret.example');
    expect(track(window1)?.kind).toBe(NowPlayingSourceKind.App);

    media.run(window1, NowPlayingCommand.Toggle);

    expect(hidden.sent).toEqual([]);
    expect(app.sent).toEqual([PageMediaAction.Pause]);
  });

  it('goes to the next or previous track only when the page answers them', (): void => {
    media.started(10);
    media.run(window1, NowPlayingCommand.Next);
    media.described(10, session);
    media.run(window1, NowPlayingCommand.Next);
    media.run(window1, NowPlayingCommand.Previous);

    expect(tab.sent).toEqual([PageMediaAction.NextTrack]);
  });

  it('mutes and unmutes, and goes to the page', (): void => {
    media.started(20);

    media.run(window2, NowPlayingCommand.ToggleMute);

    expect(track()?.isMuted).toBe(true);

    media.run(window2, NowPlayingCommand.ToggleMute);
    media.run(window2, NowPlayingCommand.Show);

    expect(app.muted).toBe(false);
    expect(app.shownIn).toEqual([window2]);
  });

  it('ignores pages it doesn’t follow, and windows with nothing to control', (): void => {
    media.started(99);
    media.run(window1, NowPlayingCommand.Toggle);

    expect(track()).toBeUndefined();
    expect(tab.sent).toEqual([]);
    expect(changes).toBe(0);
  });
});
