/**
 * Tells the user, over the page, that a pop-up was blocked.
 */
export abstract class PopupNotifier {
  /**
   * @param contentsId The page that tried.
   * @param site The site, as the user is told it.
   * @returns Returns `true` when the user chose to always allow the site's pop-ups.
   */
  public abstract blocked(contentsId: number, site: string): Promise<boolean>;

  /** Opens the pop-up the page asked for after all, as a tab of the page's window. */
  public abstract open(contentsId: number, url: string): void;
}
