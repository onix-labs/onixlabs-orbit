/**
 * What a window's shield menu changes about ad and tracker blocking.
 */
export abstract class BlockingControls {
  /** Whether blocking is on in the browser (Settings › Browser). */
  public abstract isEnabled(): boolean;

  /** Whether the user turned blocking off for a site. */
  public abstract isAllowedSite(host: string): boolean;

  /**
   * Turns blocking off for a site, or back on.
   * @param host The site.
   * @param isAllowed `true` to let the site load everything.
   */
  public abstract setAllowedSite(host: string, isAllowed: boolean): Promise<void>;
}
