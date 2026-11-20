/**
 * What the browser reads back from `notes.create-note` and `todos.create-todo`: only the title.
 */
export interface KeptItem {
  readonly title: string;
}
