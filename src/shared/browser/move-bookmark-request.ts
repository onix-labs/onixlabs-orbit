/**
 * A request to move a bookmark or folder into a folder, at a position.
 */
export interface MoveBookmarkRequest {
  readonly id: string;
  readonly parentId: string;
  readonly index: number;
}
