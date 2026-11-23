import type { PageView } from './page-view';

/**
 * Creates the pages of one window.
 */
export abstract class PageViewFactory {
  public abstract create(): PageView;

  /** Takes a page another window of the same kind let go of, still running, into this window. */
  public abstract adopt(view: PageView): void;

  /** Lets go of a page, still running, so another window can take it. */
  public abstract release(view: PageView): void;
}
