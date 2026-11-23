import type { BrowserWindowController } from '../window/browser-window-controller';
import { LocationNotices } from './location-supply';

/**
 * Tells the user about a page's location in the window of the page, over it.
 */
export class WindowLocationNotices extends LocationNotices {
  /** @param windowOf The window a page is in. */
  public constructor(private readonly windowOf: (contentsId: number) => BrowserWindowController | undefined) {
    super();
  }

  public async explain(contentsId: number): Promise<void> {
    await Promise.resolve();
    // Shown, not waited on: the page's location doesn't wait for the notice to go.
    void this.windowOf(contentsId)?.showPageNotice(
      'Your location',
      'map-pin',
      'Orbit asks the Mac’s own location service, never Google’s. macOS will ask once whether Orbit may use it.',
    );
  }

  public async refused(contentsId: number, reason: string): Promise<void> {
    await Promise.resolve();
    void this.windowOf(contentsId)?.showPageNotice('No location for this page', 'map-pin-off', reason);
  }
}
