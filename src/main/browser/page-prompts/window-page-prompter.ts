import type { BrowserWindowController } from '../window/browser-window-controller';
import { PagePrompter } from './page-prompter';
import type { PromptOutcome } from './prompt-outcome';
import type { SignInCredentials } from './sign-in-credentials';
import type { UnresponsiveChoice } from './unresponsive-choice';

const notAsked: PromptOutcome<never> = { value: undefined, stop: false };

/**
 * Shows a page's prompts in the window of the page, over the page. A page with no window (a docked
 * app running in none) is never in front, so it is never asked for.
 */
export class WindowPagePrompter extends PagePrompter {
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

  public async askSignIn(
    contentsId: number,
    site: string,
    realm: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<SignInCredentials>> {
    return (await this.windowOf(contentsId)?.askSignIn(site, realm, offerStop)) ?? notAsked;
  }

  public async askText(
    contentsId: number,
    site: string,
    message: string,
    value: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<string>> {
    return (await this.windowOf(contentsId)?.askText(site, message, value, offerStop)) ?? notAsked;
  }

  public async askLeave(contentsId: number, site: string): Promise<boolean> {
    return (await this.windowOf(contentsId)?.askLeave(site)) ?? true;
  }

  public async askUnresponsive(contentsId: number, site: string): Promise<UnresponsiveChoice | undefined> {
    return this.windowOf(contentsId)?.askUnresponsive(site);
  }
}
