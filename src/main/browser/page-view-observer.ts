import type { FoundInPage } from './found-in-page';
import type { LoadFailure } from './load-failure';
import type { OpenRequest } from './open-request';
import type { PageContextMenuRequest } from './page-context-menu-request';
import type { PageViewState } from './page-view-state';

/**
 * Receives what a page reports about itself.
 */
export abstract class PageViewObserver {
  public abstract changed(state: PageViewState): void;

  /** The page asked for a link to open in a new tab. */
  public abstract openRequested(request: OpenRequest): void;

  /** The page's own document failed to load. */
  public abstract loadFailed(failure: LoadFailure): void;

  /** The page started loading another document. */
  public abstract navigationStarted(url: string): void;

  /**
   * The page now shows another document (it committed). Per-site settings such as zoom apply only
   * from here: applied earlier, Chromium would give them to the site being left.
   */
  public abstract navigated(url: string): void;

  public abstract found(result: FoundInPage): void;

  /**
   * The page's renderer went away (it crashed, ran out of memory, or the user stopped it).
   * @param reason Chromium's reason, such as `crashed` or `oom`.
   */
  public abstract crashed(reason: string): void;

  /** The page went full screen (a video's button), filling the window, or came back from it. */
  public abstract fullScreenChanged(isFullScreen: boolean): void;

  public abstract contextMenuRequested(request: PageContextMenuRequest): void;

  /** The pointer moved onto a link (its address) or off one (`''`). */
  public abstract targetUrlChanged(url: string): void;
}
