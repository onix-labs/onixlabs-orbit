/**
 * A bookmark or folder read from a bookmarks file. A folder has no address.
 */
export interface ImportedBookmark {
  readonly title: string;
  readonly url: string | undefined;
  readonly children: ReadonlyArray<ImportedBookmark>;
}
