/**
 * A request to rename a bookmark or folder, or change a bookmark's address.
 */
export interface UpdateBookmarkRequest {
  readonly id: string;
  readonly title: string;
  readonly url?: string | undefined;
}
