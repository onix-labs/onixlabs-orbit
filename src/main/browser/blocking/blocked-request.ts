/**
 * A request a page makes, as the blocker sees it.
 */
export interface BlockedRequest {
  readonly url: string;
  /** The address of the page (the tab's top document) the request is for. */
  readonly pageUrl: string;
  /** Electron's kind of request, such as `script`, `image` or `subFrame`. */
  readonly resourceType: string;
}
