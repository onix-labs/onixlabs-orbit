import type { FoundInPage } from './found-in-page';
import type { LoadFailure } from './load-failure';
import type { OpenRequest } from './open-request';
import type { PageContextMenuRequest } from './page-context-menu-request';
import type { PageReports } from './page-reports';
import { PageViewObserver } from './page-view-observer';
import type { PageViewState } from './page-view-state';
import type { TabEntry } from './tab-entry';

/**
 * Passes one tab's page reports on, naming the tab they came from.
 */
export class TabObserver extends PageViewObserver {
  public constructor(
    private readonly reports: PageReports,
    private readonly entry: TabEntry,
  ) {
    super();
  }

  public changed(state: PageViewState): void {
    this.reports.pageChanged(this.entry, state);
  }

  public openRequested(request: OpenRequest): void {
    this.reports.pageOpenRequested(request);
  }

  public loadFailed(failure: LoadFailure): void {
    this.reports.pageLoadFailed(this.entry, failure);
  }

  public navigationStarted(url: string): void {
    this.reports.pageNavigationStarted(this.entry, url);
  }

  public navigated(url: string): void {
    this.reports.pageNavigated(this.entry, url);
  }

  public fullScreenChanged(isFullScreen: boolean): void {
    this.reports.pageFullScreen(this.entry, isFullScreen);
  }

  public crashed(reason: string): void {
    this.reports.pageCrashed(this.entry, reason);
  }

  public found(result: FoundInPage): void {
    this.reports.pageFound(this.entry, result);
  }

  public contextMenuRequested(request: PageContextMenuRequest): void {
    this.reports.pageContextMenu(this.entry, request);
  }

  public targetUrlChanged(url: string): void {
    this.reports.pageTargetUrl(this.entry, url);
  }
}
