/**
 * The sites allowed to open links in another app without asking, by the link's scheme: a site
 * allowed to open Zoom is not thereby allowed to open anything else.
 */
export abstract class AppLinkAnswers {
  /**
   * @param origin The site.
   * @param scheme The link's scheme, such as `zoommtg:`.
   */
  public abstract isAllowed(origin: string, scheme: string): boolean;

  public abstract allow(origin: string, scheme: string): Promise<void>;

  /** Forgets every answer, as clearing site permissions does. */
  public abstract clear(): Promise<void>;
}
