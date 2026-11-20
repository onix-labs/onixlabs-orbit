/**
 * What `browser.add-bookmark` bookmarks.
 */
export interface AddBookmarkInput {
  readonly url: string;
  readonly title?: string | undefined;
}
