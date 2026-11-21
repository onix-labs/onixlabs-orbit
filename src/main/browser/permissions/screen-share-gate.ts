import type { AppLogger } from '../../logging/app-logger';
import { hostOf } from '../host-of';
import type { PermissionPrompter } from './permission-prompter';
import type { ScreenShareAsk } from './screen-share-ask';
import type { ScreenSource } from './screen-source';
import type { ScreenSources } from './screen-sources';

// A choice is handed from the permission request to the display-media request that follows it at
// once; one left over (the page asked another way) is never used later.
const choiceKeptMs: number = 30_000;

interface PendingChoice {
  readonly source: ScreenSource;
  readonly at: number;
}

/**
 * Answers a page's requests to share a screen or window. Chromium asks two things in turn: the
 * `display-capture` permission, then (for `getDisplayMedia`) which screen. The permission is the
 * only check on the other way in (`getUserMedia` with a `chromeMediaSource`, which names its own
 * screen), so it is never given without asking:
 *
 * - where the system has its own picker (macOS 15 and later), the user confirms the site may share,
 *   then picks in the system's picker;
 * - elsewhere the user picks a screen or window in Orbit's prompt at the permission step, and that
 *   choice answers the display-media request.
 *
 * Nothing is remembered: every request asks, as in other browsers.
 */
export class ScreenShareGate {
  private readonly pending: Map<number, PendingChoice> = new Map<number, PendingChoice>();

  /**
   * @param sources What could be shared.
   * @param prompter Asks the user, over the page.
   * @param hasSystemPicker Whether the system's picker is used (macOS 15 and later).
   * @param logger Where refusals are logged.
   * @param now The clock.
   */
  public constructor(
    private readonly sources: ScreenSources,
    private readonly prompter: PermissionPrompter,
    public readonly hasSystemPicker: boolean,
    private readonly logger: AppLogger,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * Answers the `display-capture` permission.
   * @param ask Who asked.
   * @returns Returns whether the page may go on to share.
   */
  public async permit(ask: ScreenShareAsk): Promise<boolean> {
    const site: string | undefined = this.siteOf(ask);
    if (site === undefined) {
      return false;
    }
    if (this.hasSystemPicker) {
      return this.prompter.confirmScreenShare(ask.contentsId, site);
    }
    const source: ScreenSource | undefined = await this.ask(ask.contentsId, site);
    if (source === undefined) {
      return false;
    }
    this.pending.set(ask.contentsId, { source, at: this.now() });
    return true;
  }

  /**
   * Answers which screen a page that was given the permission sees: the one the user just chose,
   * else (Chromium skipped the permission step) the one the user chooses now.
   * @param ask Who asked.
   * @returns Returns the screen or window, or `undefined` to share nothing.
   */
  public async choose(ask: ScreenShareAsk): Promise<ScreenSource | undefined> {
    const chosen: PendingChoice | undefined = this.pending.get(ask.contentsId);
    this.pending.delete(ask.contentsId);
    if (chosen !== undefined && this.now() - chosen.at <= choiceKeptMs) {
      return chosen.source;
    }
    const site: string | undefined = this.siteOf(ask);
    return site === undefined ? undefined : this.ask(ask.contentsId, site);
  }

  private siteOf(ask: ScreenShareAsk): string | undefined {
    const site: string | undefined = hostOf(ask.origin);
    if (site === undefined) {
      this.logger.info('browser', `Refused screen sharing for ${ask.origin}.`);
    }
    return site;
  }

  private async ask(contentsId: number, site: string): Promise<ScreenSource | undefined> {
    const sources: ReadonlyArray<ScreenSource> = await this.sources.list();
    if (sources.length === 0) {
      this.logger.info('browser', 'No screens or windows to share.');
      return undefined;
    }
    const chosenId: string | undefined = await this.prompter.chooseScreen(contentsId, site, sources);
    // Only something that was offered can be shared, whatever comes back.
    return sources.find((source: ScreenSource): boolean => source.id === chosenId);
  }
}
