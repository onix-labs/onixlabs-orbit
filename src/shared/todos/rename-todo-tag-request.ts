/**
 * Renames a tag on every to-do that has it. Renaming onto a tag already in use merges the two.
 */
export interface RenameTodoTagRequest {
  readonly from: string;
  readonly to: string;
}
