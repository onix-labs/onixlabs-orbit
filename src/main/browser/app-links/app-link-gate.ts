import { safeMailtoUrl } from '@shared/web/safe-mailto-url';

import type { AppLogger } from '../../logging/app-logger';
import { hostOf } from '../host-of';
import { originOf } from '../permissions/origin-of';
import type { AppLauncher } from './app-launcher';
import type { AppLinkAnswer } from './app-link-answer';
import type { AppLinkAnswers } from './app-link-answers';
import { AppLinkHandler } from './app-link-handler';
import { AppLinkKind } from './app-link-kind';
import type { AppLinkPrompter } from './app-link-prompter';
import type { AppLinkRequest } from './app-link-request';
import type { UserActivations } from './user-activations';
import { classifyAppLink } from './classify-app-link';

/**
 * Decides what happens to a link a page follows that isn't a web page. A `mailto:` link starts a
 * new message in Orbit's mail; another app's link (Zoom, Slack, the phone) opens in that app once
 * the user agrees ("Open Zoom?"), with a choice to always allow that app's links from that site.
 *
 * Every page is treated as hostile. A link only goes anywhere when it follows a key or pointer press
 * the page's preload saw (and uses that press up, so a loop of links opens nothing more), from the
 * page in front of the user, whose site is named in the prompt. Files, scripts, the browser's own
 * pages and network shares are never opened, nor anything no app on the computer takes. A page asks
 * one question at a time.
 */
export class AppLinkGate extends AppLinkHandler {
  private readonly asking: Set<number> = new Set<number>();

  public constructor(
    private readonly activations: UserActivations,
    private readonly answers: AppLinkAnswers,
    private readonly prompter: AppLinkPrompter,
    private readonly launcher: AppLauncher,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public request(link: AppLinkRequest): void {
    void this.handle(link);
  }

  /**
   * Carries a link out; resolves once it has been refused, asked about or opened.
   * @param link The link.
   */
  public async handle(link: AppLinkRequest): Promise<void> {
    const kind: AppLinkKind = classifyAppLink(link.url);
    const origin: string | undefined = originOf(link.frameUrl);
    if (kind === AppLinkKind.Refuse || origin === undefined) {
      this.logger.warn('browser', `Refused a link to ${link.url.slice(0, 200)}.`);
      return;
    }
    // Used up whatever happens next, so a refused link can't leave the press for the next one.
    const followsPress: boolean = this.activations.consume(link.contentsId);
    if (!followsPress || !this.prompter.isInFront(link.contentsId)) {
      this.logger.warn('browser', `Refused a link to another app from ${origin}: the user didn't follow it.`);
      return;
    }
    if (kind === AppLinkKind.Mail) {
      const safe: string | undefined = safeMailtoUrl(link.url);
      if (safe === undefined) {
        this.logger.warn('browser', `Refused an email link from ${origin} that can't be read.`);
      } else {
        this.prompter.compose(link.contentsId, safe);
      }
      return;
    }
    await this.openInApp(link, origin);
  }

  private async openInApp(link: AppLinkRequest, origin: string): Promise<void> {
    const appName: string | undefined = this.launcher.appNameFor(link.url);
    if (appName === undefined) {
      this.logger.info('browser', `No app opens links like ${link.url.slice(0, 200)}.`);
      return;
    }
    const scheme: string = new URL(link.url).protocol;
    if (!this.answers.isAllowed(origin, scheme)) {
      if (this.asking.has(link.contentsId)) {
        return;
      }
      this.asking.add(link.contentsId);
      let answer: AppLinkAnswer | undefined;
      try {
        answer = await this.prompter.ask(link.contentsId, hostOf(origin) ?? origin, appName, link.url);
      } finally {
        this.asking.delete(link.contentsId);
      }
      if (answer?.open !== true) {
        return;
      }
      if (answer.always) {
        await this.answers.allow(origin, scheme);
      }
    }
    try {
      await this.launcher.open(link.url);
    } catch (error: unknown) {
      this.logger.warn('browser', `Could not open a link in ${appName}.`, error);
    }
  }
}
