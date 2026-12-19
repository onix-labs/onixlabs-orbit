import { isAcceptablePageIconUrl } from '@shared/media/is-acceptable-page-icon-url';
import { maxMediaTextLength } from '@shared/media/media-text-limits';
import { NowPlayingCommand } from '@shared/media/now-playing-command';
import type { NowPlayingState } from '@shared/media/now-playing-state';
import type { NowPlayingTrack } from '@shared/media/now-playing-track';
import { PageMediaAction } from '@shared/media/page-media-action';
import type { PageMediaSession } from '@shared/media/page-media-session';

import type { NowPlayingPage } from './now-playing-page';

/** Hears that some window's media player may show something else. */
export type NowPlayingChangeListener = () => void;

interface NowPlayingEntry {
  readonly page: NowPlayingPage;
  title: string;
  iconUrl: string | undefined;
  url: string;
  session: PageMediaSession | undefined;
  isPlaying: boolean;
  /** When the page last started playing (an ever-rising count), or `undefined` once dropped. */
  startedAt: number | undefined;
}

const nothing: NowPlayingState = { track: undefined };

/**
 * What every window's media player shows. Every tab's and docked app's page reports here when it
 * starts or stops playing, navigates, or closes; a window's player shows the page that most
 * recently started playing among those it may see, and keeps it after a pause so the user can play
 * it again. A page is dropped when it closes or goes to another site. A private window's pages show
 * only in that window's player; other windows never see them.
 */
export class NowPlaying {
  private readonly entries: Map<number, NowPlayingEntry> = new Map<number, NowPlayingEntry>();
  private readonly listeners: Set<NowPlayingChangeListener> = new Set<NowPlayingChangeListener>();
  private count: number = 0;

  /** Starts following a page. A page already followed is followed afresh. */
  public register(page: NowPlayingPage): void {
    this.entries.set(page.contentsId, {
      page,
      title: '',
      iconUrl: undefined,
      url: '',
      session: undefined,
      isPlaying: false,
      startedAt: undefined,
    });
  }

  public onChanged(listener: NowPlayingChangeListener): void {
    this.listeners.add(listener);
  }

  /** The page started playing sound or video. */
  public started(contentsId: number): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      this.count += 1;
      entry.startedAt = this.count;
      entry.isPlaying = true;
    });
  }

  /** The page's sound or video paused (or ended). It stays the source, to play again. */
  public paused(contentsId: number): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      entry.isPlaying = false;
    });
  }

  /** The page's title changed, which the player shows when the page names no track. */
  public titled(contentsId: number, title: string): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      entry.title = title;
    });
  }

  /** The page's icon changed, which the player shows when the page gives no artwork. */
  public iconed(contentsId: number, iconUrl: string | undefined): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      entry.iconUrl = iconUrl;
    });
  }

  /** The page says what it plays (through the Media Session API), as its preload read it. */
  public described(contentsId: number, session: PageMediaSession): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      entry.session = session;
    });
  }

  /**
   * The page now shows another document. On another site it is no longer a source; on the same
   * site it stays, but what the old document said about its track is gone with it.
   */
  public navigated(contentsId: number, url: string): void {
    this.update(contentsId, (entry: NowPlayingEntry): void => {
      if (siteOf(entry.url) !== siteOf(url)) {
        entry.startedAt = undefined;
        entry.isPlaying = false;
      }
      entry.url = url;
      entry.session = undefined;
      entry.iconUrl = undefined;
    });
  }

  /** Something about the page's sound changed (it was muted elsewhere, say): tell the windows. */
  public refreshed(contentsId: number): void {
    this.update(contentsId, (): void => undefined);
  }

  public closed(contentsId: number): void {
    const entry: NowPlayingEntry | undefined = this.entries.get(contentsId);
    this.entries.delete(contentsId);
    if (entry?.startedAt !== undefined) {
      this.changed();
    }
  }

  /**
   * What one window's player shows.
   * @param windowId The window's web contents id.
   */
  public stateFor(windowId: number): NowPlayingState {
    const entry: NowPlayingEntry | undefined = this.sourceFor(windowId);
    return entry === undefined ? nothing : { track: trackOf(entry) };
  }

  /**
   * Does what a window's player asked to its source. A window with no source does nothing.
   * @param windowId The window's web contents id.
   * @param command What its button asked.
   */
  public run(windowId: number, command: NowPlayingCommand): void {
    const entry: NowPlayingEntry | undefined = this.sourceFor(windowId);
    if (entry === undefined) {
      return;
    }
    const controls: NowPlayingPage['controls'] = entry.page.controls;
    switch (command) {
      case NowPlayingCommand.Toggle:
        controls.send(entry.isPlaying ? PageMediaAction.Pause : PageMediaAction.Play);
        return;
      case NowPlayingCommand.Next:
        if (entry.session?.canGoNext === true) {
          controls.send(PageMediaAction.NextTrack);
        }
        return;
      case NowPlayingCommand.Previous:
        if (entry.session?.canGoPrevious === true) {
          controls.send(PageMediaAction.PreviousTrack);
        }
        return;
      case NowPlayingCommand.ToggleMute:
        controls.setMuted(!controls.isMuted());
        this.changed();
        return;
      case NowPlayingCommand.Show:
        controls.show(windowId);
        return;
    }
  }

  private sourceFor(windowId: number): NowPlayingEntry | undefined {
    let latest: NowPlayingEntry | undefined = undefined;
    for (const entry of this.entries.values()) {
      const isVisible: boolean = entry.page.privateWindowId === undefined || entry.page.privateWindowId === windowId;
      if (
        isVisible &&
        entry.startedAt !== undefined &&
        (latest?.startedAt === undefined || entry.startedAt > latest.startedAt)
      ) {
        latest = entry;
      }
    }
    return latest;
  }

  private update(contentsId: number, change: (entry: NowPlayingEntry) => void): void {
    const entry: NowPlayingEntry | undefined = this.entries.get(contentsId);
    if (entry === undefined) {
      return;
    }
    const wasSource: boolean = entry.startedAt !== undefined;
    change(entry);
    if (wasSource || entry.startedAt !== undefined) {
      this.changed();
    }
  }

  private changed(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function trackOf(entry: NowPlayingEntry): NowPlayingTrack {
  const session: PageMediaSession | undefined = entry.session;
  const title: string =
    session !== undefined && session.title !== '' ? session.title : entry.title.slice(0, maxMediaTextLength);
  return {
    kind: entry.page.kind,
    title: title === '' ? hostOf(entry.url) : title,
    artist: session?.artist ?? '',
    artworkUrl: session?.artworkUrl,
    iconUrl: entry.iconUrl !== undefined && isAcceptablePageIconUrl(entry.iconUrl) ? entry.iconUrl : undefined,
    isPlaying: entry.isPlaying,
    isMuted: entry.page.controls.isMuted(),
    canGoNext: session?.canGoNext === true,
    canGoPrevious: session?.canGoPrevious === true,
  };
}

// The site a page is on: its host, so moving between a site's pages keeps the page the source.
function siteOf(url: string): string {
  return url === '' ? '' : hostOf(url);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.slice(0, maxMediaTextLength);
  } catch {
    return '';
  }
}
