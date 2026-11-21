/**
 * A bookmark or folder as Neo kept it in `bookmarks.json` (Neo's `BookmarkNode`). The top level of
 * the list is Neo's bookmarks bar.
 */
export interface NeoBookmark {
  readonly kind: string;
  readonly title: string;
  readonly url?: string | undefined;
  readonly children?: ReadonlyArray<NeoBookmark> | undefined;
}
