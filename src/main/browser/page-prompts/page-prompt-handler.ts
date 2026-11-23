import type { SignInCredentials } from './sign-in-credentials';
import type { SignInRequest } from './sign-in-request';
import type { UnresponsiveChoice } from './unresponsive-choice';

/**
 * Answers what a page view needs a person for: HTTP sign-in, "Leave this page?" and "This page
 * isn't responding".
 */
export abstract class PagePromptHandler {
  /** @returns Returns what the user typed, or `undefined` to cancel the sign-in. */
  public abstract signIn(contentsId: number, request: SignInRequest): Promise<SignInCredentials | undefined>;

  /** @returns Returns `true` to leave the page, `false` to stay. */
  public abstract leave(contentsId: number, pageUrl: string): Promise<boolean>;

  public abstract unresponsive(contentsId: number, pageUrl: string): Promise<UnresponsiveChoice>;

  /** Forgets a page that closed. */
  public abstract forget(contentsId: number): void;
}
