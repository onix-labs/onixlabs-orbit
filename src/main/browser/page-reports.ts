import type { FoundInPage } from './found-in-page';
import type { LoadFailure } from './load-failure';
import type { OpenRequest } from './open-request';
import type { PageContextMenuRequest } from './page-context-menu-request';
import type { PageViewState } from './page-view-state';
import type { TabEntry } from './tab-entry';

/**
 * Receives each tab's page reports, told apart by the tab they came from.
 */
export abstract class PageReports {
  public abstract pageChanged(entry: TabEntry, state: PageViewState): void;

  public abstract pageOpenRequested(request: OpenRequest): void;

  public abstract pageLoadFailed(entry: TabEntry, failure: LoadFailure): void;

  public abstract pageNavigationStarted(entry: TabEntry, url: string): void;

  public abstract pageNavigated(entry: TabEntry, url: string): void;

  public abstract pageFound(entry: TabEntry, result: FoundInPage): void;

  public abstract pageCrashed(entry: TabEntry, reason: string): void;

  public abstract pageFullScreen(entry: TabEntry, isFullScreen: boolean): void;

  public abstract pageContextMenu(entry: TabEntry, request: PageContextMenuRequest): void;

  public abstract pageTargetUrl(entry: TabEntry, url: string): void;
}
