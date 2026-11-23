/**
 * How a folder-wide action went.
 */
export interface FolderActionResult {
  readonly done: number;
  readonly failed: number;
}
