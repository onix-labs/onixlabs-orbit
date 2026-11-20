import type { PageViewObserver } from './page-view-observer';
import type { ViewBounds } from './view-bounds';

/**
 * One web page drawn in a window. An abstraction over Electron's `WebContentsView`, so the tab
 * logic can be tested without Electron.
 */
export abstract class PageView {
  /** The id of the page's web contents, which its messages and permission requests carry. */
  public abstract readonly contentsId: number;

  /** Starts loading an address. Failures are reported to the observer, not as a rejection. */
  public abstract load(url: string): void;

  public abstract goBack(): void;

  public abstract goForward(): void;

  public abstract reload(ignoreCache: boolean): void;

  public abstract stop(): void;

  public abstract show(bounds: ViewBounds): void;

  public abstract hide(): void;

  public abstract focus(): void;

  public abstract close(): void;

  public abstract setMuted(isMuted: boolean): void;

  public abstract setZoomFactor(factor: number): void;

  public abstract find(text: string, forward: boolean, findNext: boolean): void;

  public abstract stopFinding(): void;

  public abstract print(): void;

  public abstract copy(): void;

  public abstract paste(): void;

  /** Downloads an address the page shows, such as an image, as if the user saved it. */
  public abstract download(url: string): void;

  /** Opens the developer tools for the page. Only offered when Orbit is not packaged. */
  public abstract inspect(): void;

  public abstract observe(observer: PageViewObserver): void;
}
