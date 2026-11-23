import type { SavedLogin } from '@shared/browser/saved-login';
import type { SignInFieldBox } from '@shared/browser/sign-in-form-messages';

import type { BrowserWindowController } from '../window/browser-window-controller';
import { PasswordPrompter, type SaveLoginChoice, type SaveLoginQuestion } from './password-prompter';

/**
 * Asks about sign-ins in the window of the page, over the page. Saved sign-ins are offered only by
 * a tab's field, where Orbit knows where the field sits; a sign-in window can still save one.
 */
export class WindowPasswordPrompter extends PasswordPrompter {
  /**
   * @param windowOf The window a page is in, or that a sign-in window belongs to.
   * @param tabWindowOf The window a tab's page is in.
   */
  public constructor(
    private readonly windowOf: (contentsId: number) => BrowserWindowController | undefined,
    private readonly tabWindowOf: (contentsId: number) => BrowserWindowController | undefined,
  ) {
    super();
  }

  public async askSave(contentsId: number, question: SaveLoginQuestion): Promise<SaveLoginChoice | undefined> {
    return this.windowOf(contentsId)?.askSaveLogin(question);
  }

  public async chooseLogin(
    contentsId: number,
    box: SignInFieldBox,
    logins: ReadonlyArray<SavedLogin>,
  ): Promise<string | undefined> {
    const window: BrowserWindowController | undefined = this.tabWindowOf(contentsId);
    return window?.isShowingPage(contentsId) === true ? window.chooseLogin(box, logins) : undefined;
  }
}
