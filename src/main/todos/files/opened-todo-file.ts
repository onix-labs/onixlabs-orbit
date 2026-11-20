/**
 * A file the user picked to import.
 */
export interface OpenedTodoFile {
  /** Its name, without the folder. */
  readonly name: string;
  readonly content: string;
}
