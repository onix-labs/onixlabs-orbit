/**
 * What a window's padlock menu shows and changes about the page's site: its cookies and stored
 * data, and whether other sites' cookies are let through on it.
 */
export abstract class SiteControls {
  /** Whether other sites' cookies are blocked (Settings › Browser › Privacy). */
  public abstract isBlockingThirdPartyCookies(): boolean;

  /**
   * Whether the exceptions may be changed here. A private window can't: what it chooses would be
   * kept after it closes.
   */
  public abstract readonly canChangeExceptions: boolean;

  /** Whether other sites' cookies are let through on a site (by host). */
  public abstract allowsThirdPartyCookies(host: string): boolean;

  /** Lets other sites' cookies through on a site (by host), or blocks them there again. */
  public abstract setAllowsThirdPartyCookies(host: string, isAllowed: boolean): Promise<void>;

  /**
   * How many cookies the window's session keeps for a site.
   * @param site The site (its registrable domain).
   */
  public abstract countCookies(site: string): Promise<number>;

  /**
   * Clears a site's cookies (its subdomains' too) and what its pages stored, in the window's
   * session.
   * @param site The site (its registrable domain).
   * @param origins The origins its pages were shown from, whose storage goes with it.
   */
  public abstract clearSite(site: string, origins: ReadonlyArray<string>): Promise<void>;
}
