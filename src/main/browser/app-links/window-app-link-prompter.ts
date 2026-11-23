import type { BrowserWindowController } from '../window/browser-window-controller';
import type { AppLinkAnswer } from './app-link-answer';
import { AppLinkPrompter } from './app-link-prompter';

/**
 * Asks about links to other apps in the window of the page that followed one, over the page. A
 * page with no window (a docked app running in none) is never in front, so its links go nowhere.
 */
export class WindowAppLinkPrompter extends AppLinkPrompter {
  /**
   * @param windowOf The window a page is in.
   * @param focusedWindow The window the user is working in, if it is a browser window.
   */
  public constructor(
    private readonly windowOf: (contentsId: number) => BrowserWindowController | undefined,
    private readonly focusedWindow: () => BrowserWindowController | undefined,
  ) {
    super();
  }

  public isInFront(contentsId: number): boolean {
    const window: BrowserWindowController | undefined = this.windowOf(contentsId);
    return window !== undefined && window === this.focusedWindow() && window.isShowingPage(contentsId);
  }

  public async ask(contentsId: number, site: string, appName: string, url: string): Promise<AppLinkAnswer | undefined> {
    return this.windowOf(contentsId)?.askAppLink(site, appName, url);
  }

  public compose(contentsId: number, mailto: string): void {
    this.windowOf(contentsId)?.composeMail(mailto);
  }
}
