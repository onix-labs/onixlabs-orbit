import type { SignInFill } from '@shared/browser/sign-in-form-messages';

/**
 * What the password manager needs of the pages themselves.
 */
export abstract class LoginPages {
  /** The address of a page's top document now, if it is still open. */
  public abstract currentUrl(contentsId: number): string | undefined;

  /** Whether a page is in a private window, where sign-ins are filled but never saved. */
  public abstract isPrivate(contentsId: number): boolean;

  /** Calls back once, the next time the page's top document moves to another address. */
  public abstract afterNextNavigation(contentsId: number, callback: () => void): void;

  /** Has the page's preload put a chosen sign-in into the field the user is in. */
  public abstract fill(contentsId: number, fill: SignInFill): void;
}
