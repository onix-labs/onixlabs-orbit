/**
 * A page asking to follow a link that isn't a web page.
 */
export interface AppLinkRequest {
  /** The page (tab or docked app) it came from. */
  readonly contentsId: number;
  /** The address of the frame that asked, which may be another site's frame inside the page. */
  readonly frameUrl: string;
  readonly url: string;
}
