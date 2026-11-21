/**
 * Learns sites' icons from the pages tabs show.
 */
export abstract class SiteIconRecorder {
  /**
   * A page reported its icon.
   * @param pageUrl The page's address.
   * @param iconUrl The icon's address, as the page gave it.
   */
  public abstract seen(pageUrl: string, iconUrl: string): void;
}
