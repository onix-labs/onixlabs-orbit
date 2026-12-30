import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { ShellCommand } from '@shared/browser/shell-command';
import type { TabId } from '@shared/browser/tab-id';
import type { Suggestion } from '@shared/popups/suggestion';

/**
 * What a browser window tells its own page.
 */
export abstract class ShellEvents {
  public abstract stateChanged(state: BrowserState): void;

  public abstract found(result: FindResult): void;

  /**
   * @param command What the page is to do.
   * @param tabId The tab it is about, when it isn't the one shown.
   */
  public abstract command(command: ShellCommand, tabId?: TabId): void;

  public abstract suggestionChosen(suggestion: Suggestion): void;

  /** Takes the window to Orbit's mail with a new message filled from a `mailto:` link. */
  public abstract composeMail(mailto: string): void;

  /** Takes the window to the browser, from whatever part it shows. */
  public abstract showBrowser(): void;
}
