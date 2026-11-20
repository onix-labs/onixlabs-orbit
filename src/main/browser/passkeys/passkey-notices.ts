import { hostOf } from '../host-of';

/**
 * Decides when to explain a declined passkey request: once per site per launch, so a sign-in page
 * that asks again and again doesn't nag. Ported from Neo, which used a native dialog; Orbit shows
 * the notice over the page.
 */
export class PasskeyNotices {
  private readonly explained: Set<string> = new Set<string>();

  /**
   * @param frameUrl The address of the frame whose request was declined.
   * @returns Returns the site to name in the notice, or `undefined` when it was already explained.
   */
  public shouldExplain(frameUrl: string | undefined): string | undefined {
    const host: string = (frameUrl === undefined ? undefined : hostOf(frameUrl)) ?? 'This site';
    if (this.explained.has(host)) {
      return undefined;
    }
    this.explained.add(host);
    return host;
  }
}
