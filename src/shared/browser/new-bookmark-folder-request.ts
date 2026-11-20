/**
 * A request to make a bookmark folder.
 */
export interface NewBookmarkFolderRequest {
  readonly parentId: string;
  readonly title: string;
}
