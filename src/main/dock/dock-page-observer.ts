import type { FoundInPage } from '../browser/found-in-page';
import type { LoadFailure } from '../browser/load-failure';
import type { OpenRequest } from '../browser/open-request';
import type { PageContextMenuRequest } from '../browser/page-context-menu-request';
import { PageViewObserver } from '../browser/page-view-observer';
import type { PageViewState } from '../browser/page-view-state';
import type { AppLogger } from '../logging/app-logger';

/**
 * Passes on what one docked app's page reports that the dock uses: its state, the links it opens
 * in a new window, and each page it arrives at (where its zoom is applied again). The rest serves the browser's own tabs (find, the page menu, Orbit's error
 * page), which a docked app does not have.
 */
export class DockPageObserver extends PageViewObserver {
  public constructor(
    private readonly onChanged: (state: PageViewState) => void,
    private readonly onOpenRequested: (url: string) => void,
    private readonly onNavigated: (url: string) => void,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public changed(state: PageViewState): void {
    this.onChanged(state);
  }

  public openRequested(request: OpenRequest): void {
    this.onOpenRequested(request.url);
  }

  public loadFailed(failure: LoadFailure): void {
    // The site's own page stays, as it was before; the app's Reload tries again.
    this.logger.debug('dock', `A docked page did not load ${failure.url}: ${failure.description}.`);
  }

  public navigationStarted(_url: string): void {
    // The dock follows the page through `changed`.
  }

  public navigated(url: string): void {
    this.onNavigated(url);
  }

  public fullScreenChanged(_isFullScreen: boolean): void {
    // The page view fills the window itself.
  }

  public crashed(reason: string): void {
    // The app's Reload brings it back.
    this.logger.warn('dock', `A docked page stopped: ${reason}.`);
  }

  public found(_result: FoundInPage): void {
    // The dock offers no find bar.
  }

  public contextMenuRequested(_request: PageContextMenuRequest): void {
    // The page menu belongs to the browser's windows, which a docked app is not drawn by.
  }

  public targetUrlChanged(_url: string): void {
    // The link address is shown over the browser's pages only.
  }
}
