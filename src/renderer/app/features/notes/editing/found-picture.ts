/** A Markdown picture, `![alt](source)`, found in the note. */
export interface FoundPicture {
  /** Where its Markdown starts. */
  readonly from: number;
  /** Where its Markdown ends. */
  readonly to: number;
  readonly source: string;
  readonly alt: string;
}
