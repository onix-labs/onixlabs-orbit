/**
 * A request to bookmark a page.
 */
export interface NewBookmarkRequest {
  /** The folder; the bookmarks bar when not given. */
  readonly parentId?: string | undefined;
  readonly title: string;
  readonly url: string;
}
