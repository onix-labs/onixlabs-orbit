/**
 * A text box's text and selection, before or after an edit.
 */
export interface TextEdit {
  readonly text: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
}
