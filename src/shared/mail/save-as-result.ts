/**
 * How Save As went: saved under the name the user chose, or cancelled.
 */
export interface SaveAsResult {
  readonly isSaved: boolean;
  readonly fileName: string;
}
