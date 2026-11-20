import type { OpenRequestListener } from './open-request-listener';
import type { PageViewListener } from './page-view-listener';
import type { ViewBounds } from './view-bounds';

/**
 * One web page drawn in a window. An abstraction over Electron's `WebContentsView`, so the tab
 * logic can be tested without Electron.
 */
export abstract class PageView {
  /** Starts loading an address. Failures show up in the page's state, not as a rejection. */
  public abstract load(url: string): void;

  public abstract goBack(): void;

  public abstract goForward(): void;

  public abstract reload(): void;

  public abstract stop(): void;

  public abstract show(bounds: ViewBounds): void;

  public abstract hide(): void;

  public abstract close(): void;

  public abstract onChange(listener: PageViewListener): void;

  public abstract onOpenRequest(listener: OpenRequestListener): void;
}
