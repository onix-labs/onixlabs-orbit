/**
 * Why a note's attachment needs the user's word before it opens, as a download would.
 */
export enum NoteAttachmentRisk {
  /** It can run programs or install software. */
  Dangerous = 'dangerous',
  /** Its name says one kind of file, its content another. */
  Mismatch = 'mismatch',
}
