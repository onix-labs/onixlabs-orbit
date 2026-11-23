import type { PromptOutcome } from './prompt-outcome';
import type { SignInCredentials } from './sign-in-credentials';
import type { UnresponsiveChoice } from './unresponsive-choice';

/**
 * Shows the prompts a page causes, over the page, in its window. Every prompt names who is asking
 * as Orbit knows it (the site's host, never a page's own words for itself).
 */
export abstract class PagePrompter {
  /**
   * Whether the page is the one in front of the user: the tab (or docked app) showing in the
   * focused window. A prompt from a page in the background could pass for the page in front's.
   * @param contentsId The page.
   */
  public abstract isInFront(contentsId: number): boolean;

  /**
   * Asks for a user name and password.
   * @param contentsId The page.
   * @param site Who is asking, as the user is told it.
   * @param realm What the server says the sign-in is for, already made safe to show.
   * @param offerStop Whether to offer "Stop this page asking".
   */
  public abstract askSignIn(
    contentsId: number,
    site: string,
    realm: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<SignInCredentials>>;

  /**
   * Asks for a line of text, as `prompt()` does.
   * @param contentsId The page.
   * @param site Who is asking.
   * @param message The page's question, already made safe to show.
   * @param value What the field starts with.
   * @param offerStop Whether to offer "Stop this page asking".
   */
  public abstract askText(
    contentsId: number,
    site: string,
    message: string,
    value: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<string>>;

  /**
   * Asks whether to leave a page that says it has changes not saved.
   * @param contentsId The page.
   * @param site The site.
   * @returns Returns `true` to leave, `false` to stay.
   */
  public abstract askLeave(contentsId: number, site: string): Promise<boolean>;

  /**
   * Asks what to do about a page that has stopped responding.
   * @param contentsId The page.
   * @param site The site.
   * @returns Returns the choice, or `undefined` when the prompt was dismissed (wait).
   */
  public abstract askUnresponsive(contentsId: number, site: string): Promise<UnresponsiveChoice | undefined>;
}
