/**
 * How the editor shows a note.
 */
export enum EditorMode {
  /** Only the Markdown source. */
  Write = 'write',
  /** The source and the rendered note side by side. */
  Split = 'split',
  /** Only the rendered note. */
  Preview = 'preview',
}
