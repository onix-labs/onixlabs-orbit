/**
 * How `notes.update-note` changes a note's text.
 */
export enum NoteUpdateMode {
  /** Adds the text at the end, after a blank line. */
  Append = 'append',
  /** Replaces the whole text. */
  Replace = 'replace',
}
