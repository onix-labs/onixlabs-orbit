import type { PageView } from './page-view';

/**
 * Creates the pages of one window.
 */
export abstract class PageViewFactory {
  public abstract create(): PageView;
}
