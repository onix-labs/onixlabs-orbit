/**
 * The line the caret is on.
 */
export interface CaretLine {
  /** Where the line starts in the note. */
  readonly from: number;
  readonly text: string;
  /** The caret's place in the line. */
  readonly caret: number;
}
