import type { SavedLogin } from '@shared/browser/saved-login';
import type { SignInFieldBox } from '@shared/browser/sign-in-form-messages';

/** What the user said to "Save password?". */
export enum SaveLoginChoice {
  Save = 'save',
  /** Never offer to save one for this site. */
  Never = 'never',
}

/** A sign-in Orbit offers to save. Never its password. */
export interface SaveLoginQuestion {
  readonly origin: string;
  readonly username: string;
  /** The site has a sign-in with this username already, with another password. */
  readonly isUpdate: boolean;
}

/**
 * Asks the user about a page's sign-ins, over the page in its window.
 */
export abstract class PasswordPrompter {
  /**
   * Asks whether to save (or update) a sign-in the user just sent.
   * @returns Returns the choice, or `undefined` for "Not now" or no answer.
   */
  public abstract askSave(contentsId: number, question: SaveLoginQuestion): Promise<SaveLoginChoice | undefined>;

  /**
   * Shows the site's saved sign-ins by the field the user moved into.
   * @param box Where the field sits in the page.
   * @returns Returns the id of the sign-in chosen, or `undefined` when none was.
   */
  public abstract chooseLogin(
    contentsId: number,
    box: SignInFieldBox,
    logins: ReadonlyArray<SavedLogin>,
  ): Promise<string | undefined>;
}
