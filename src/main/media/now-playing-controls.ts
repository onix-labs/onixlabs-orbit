import type { PageMediaAction } from '@shared/media/page-media-action';

/**
 * What the media player can do to one page: an abstraction over its web contents and over the
 * tab or docked app that shows it, so the choice of sound can be tested without Electron.
 */
export abstract class NowPlayingControls {
  /** Asks the page's player to play, pause, or go to the next or previous track. */
  public abstract send(action: PageMediaAction): void;

  public abstract isMuted(): boolean;

  public abstract setMuted(isMuted: boolean): void;

  /**
   * Goes to the tab or docked app that shows the page.
   * @param windowId The window whose media player asked.
   */
  public abstract show(windowId: number): void;
}
