/**
 * What the notebook name dialog asks.
 */
export interface NotebookNameData {
  readonly heading: string;
  readonly name: string;
  readonly confirmLabel: string;
  /** An example name; a notebook's by default. */
  readonly placeholder?: string | undefined;
}
