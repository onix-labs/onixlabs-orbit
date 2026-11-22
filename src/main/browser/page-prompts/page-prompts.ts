import type { AppLogger } from '../../logging/app-logger';
import { hostOf } from '../host-of';
import { originOf } from '../permissions/origin-of';
import type { PagePromptGuard } from './page-prompt-guard';
import { PagePromptHandler } from './page-prompt-handler';
import type { PagePrompter } from './page-prompter';
import type { PromptOutcome } from './prompt-outcome';
import { quotePageText } from './quote-page-text';
import type { SignInCredentials } from './sign-in-credentials';
import type { SignInRequest } from './sign-in-request';
import { UnresponsiveChoice } from './unresponsive-choice';

/** As much of a page's own words as a prompt shows. */
const messageLength: number = 300;
const realmLength: number = 120;
const valueLength: number = 2000;

/**
 * The prompts web pages cause: HTTP sign-in (for sites and proxies), `prompt()`, "Leave this page?"
 * and "This page isn't responding". Every page is treated as hostile:
 *
 * - each prompt names who is asking as Orbit knows it (the host of the address or frame that asked,
 *   and the page it sits in when that is another site), never by the page's own words, which are
 *   shown on one line, cut short, as the page's;
 * - only the page in front of the user may ask; a page in the background is answered "no";
 * - a page asks one question at a time, and from its third prompt for a site on, the user may stop
 *   it asking; after that its prompts are answered "no" without showing anything.
 */
export class PagePrompts extends PagePromptHandler {
  private readonly asking: Set<number> = new Set<number>();

  public constructor(
    private readonly prompter: PagePrompter,
    private readonly guard: PagePromptGuard,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  /**
   * Asks for a user name and password for a site's or a proxy's HTTP sign-in.
   * @param contentsId The page whose request asked.
   * @param request The sign-in request.
   * @returns Returns what the user typed, or `undefined` to cancel the sign-in.
   */
  public async signIn(contentsId: number, request: SignInRequest): Promise<SignInCredentials | undefined> {
    const origin: string | undefined = request.isProxy
      ? `proxy ${request.host}:${String(request.port)}`
      : originOf(request.url);
    if (origin === undefined) {
      return undefined;
    }
    const site: string = request.isProxy
      ? `The proxy ${request.host}:${String(request.port)}`
      : this.siteOf(request.url, request.pageUrl);
    return this.ask(contentsId, origin, async (offerStop: boolean): Promise<PromptOutcome<SignInCredentials>> =>
      this.prompter.askSignIn(contentsId, site, quotePageText(request.realm, realmLength), offerStop),
    );
  }

  /**
   * Asks for a line of text for a page's `prompt()`.
   * @param contentsId The page.
   * @param frameUrl The address of the frame that called it.
   * @param pageUrl The address of the page.
   * @param message The page's question.
   * @param value What the field starts with.
   * @returns Returns the text, or `undefined` when the user cancelled (the page gets `null`).
   */
  public async text(
    contentsId: number,
    frameUrl: string,
    pageUrl: string,
    message: string,
    value: string,
  ): Promise<string | undefined> {
    const origin: string | undefined = originOf(frameUrl);
    if (origin === undefined) {
      return undefined;
    }
    const site: string = this.siteOf(frameUrl, pageUrl);
    const answer: string | undefined = await this.ask(
      contentsId,
      origin,
      async (offerStop: boolean): Promise<PromptOutcome<string>> =>
        this.prompter.askText(
          contentsId,
          site,
          quotePageText(message, messageLength),
          quotePageText(value, valueLength),
          offerStop,
        ),
    );
    return answer?.slice(0, valueLength);
  }

  /**
   * Asks whether to leave a page with changes it says aren't saved. A page in the background (its
   * tab closed from the strip, say) is left without asking: the user chose to close it.
   * @param contentsId The page.
   * @param pageUrl Its address.
   * @returns Returns `true` to leave.
   */
  public async leave(contentsId: number, pageUrl: string): Promise<boolean> {
    if (!this.prompter.isInFront(contentsId)) {
      return true;
    }
    const origin: string = originOf(pageUrl) ?? pageUrl;
    if (this.guard.isStopped(contentsId, origin)) {
      return true;
    }
    return this.prompter.askLeave(contentsId, hostOf(pageUrl) ?? 'This page');
  }

  /**
   * Asks what to do about a page that has stopped responding.
   * @param contentsId The page.
   * @param pageUrl Its address.
   * @returns Returns the choice; waiting unless the user stops the page.
   */
  public async unresponsive(contentsId: number, pageUrl: string): Promise<UnresponsiveChoice> {
    if (!this.prompter.isInFront(contentsId)) {
      return UnresponsiveChoice.Wait;
    }
    return (await this.prompter.askUnresponsive(contentsId, hostOf(pageUrl) ?? 'This page')) ?? UnresponsiveChoice.Wait;
  }

  /** Forgets a page that closed. */
  public forget(contentsId: number): void {
    this.guard.forget(contentsId);
    this.asking.delete(contentsId);
  }

  private async ask<TValue>(
    contentsId: number,
    origin: string,
    show: (offerStop: boolean) => Promise<PromptOutcome<TValue>>,
  ): Promise<TValue | undefined> {
    if (this.guard.isStopped(contentsId, origin) || this.asking.has(contentsId)) {
      return undefined;
    }
    if (!this.prompter.isInFront(contentsId)) {
      this.logger.info('browser', `Refused a prompt from ${origin}: its page isn’t in front.`);
      return undefined;
    }
    this.asking.add(contentsId);
    try {
      const offerStop: boolean = this.guard.offersStop(contentsId, origin);
      this.guard.shown(contentsId, origin);
      const outcome: PromptOutcome<TValue> = await show(offerStop);
      if (outcome.stop && offerStop) {
        this.guard.stop(contentsId, origin);
        return undefined;
      }
      return outcome.value;
    } finally {
      this.asking.delete(contentsId);
    }
  }

  // Who is asking: the host of what asked, and the page it is on when that is another site, so a
  // frame (or a picture) from elsewhere can't pass for the page the user is looking at.
  private siteOf(url: string, pageUrl: string): string {
    const host: string = hostOf(url) ?? url;
    const pageHost: string | undefined = hostOf(pageUrl);
    return pageHost === undefined || pageHost === host ? host : `${host} (on ${pageHost})`;
  }
}
