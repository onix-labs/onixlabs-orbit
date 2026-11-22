import { PagePromptHandler } from './page-prompt-handler';
import type { SignInCredentials } from './sign-in-credentials';
import type { SignInRequest } from './sign-in-request';
import { UnresponsiveChoice } from './unresponsive-choice';

/**
 * Lends the browser's page prompts to the dock, so a docked app's sign-in, "Leave this page?" and
 * "isn't responding" are asked over it as a tab's are. Until the browser provides them, sign-in is
 * cancelled, leaving goes ahead and a stuck page is waited for.
 */
export class PagePromptsSlot extends PagePromptHandler {
  private handler: PagePromptHandler | undefined = undefined;

  public provide(handler: PagePromptHandler): void {
    if (this.handler !== undefined) {
      throw new Error('The page prompts were already provided.');
    }
    this.handler = handler;
  }

  public async signIn(contentsId: number, request: SignInRequest): Promise<SignInCredentials | undefined> {
    return this.handler?.signIn(contentsId, request);
  }

  public async leave(contentsId: number, pageUrl: string): Promise<boolean> {
    return (await this.handler?.leave(contentsId, pageUrl)) ?? true;
  }

  public async unresponsive(contentsId: number, pageUrl: string): Promise<UnresponsiveChoice> {
    return (await this.handler?.unresponsive(contentsId, pageUrl)) ?? UnresponsiveChoice.Wait;
  }

  public forget(contentsId: number): void {
    this.handler?.forget(contentsId);
  }
}
