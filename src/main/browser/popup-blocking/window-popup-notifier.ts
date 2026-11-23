import type { BrowserWindowController } from '../window/browser-window-controller';
import { PopupNotifier } from './popup-notifier';

/**
 * Tells of blocked pop-ups in the window of the page that tried, over the page.
 */
export class WindowPopupNotifier extends PopupNotifier {
  public constructor(private readonly windowOf: (contentsId: number) => BrowserWindowController | undefined) {
    super();
  }

  public async blocked(contentsId: number, site: string): Promise<boolean> {
    return (await this.windowOf(contentsId)?.explainBlockedPopup(site)) === true;
  }

  public open(contentsId: number, url: string): void {
    this.windowOf(contentsId)?.tabs.openUrl(url, false);
  }
}
