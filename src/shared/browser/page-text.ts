/**
 * A page's visible text, as its preload read it. Untrusted: it is whatever the page shows.
 */
export interface PageText {
  readonly token: string;
  readonly text: string;
  readonly isTruncated: boolean;
}
