/**
 * A website's icon, kept so bookmarks can show it without going to the site each time.
 */
export interface SiteIcon {
  /** The site's host, in lower case. */
  readonly host: string;
  /** The icon, as a `data:` image. */
  readonly iconUrl: string;
}
