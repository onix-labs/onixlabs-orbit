/**
 * Whether a note's PDF can be shown inside the note.
 */
export enum NotePdfStatus {
  /** Here are its bytes. */
  Ready = 'ready',
  /** The notes do not keep it (deleted, or never copied over). */
  Missing = 'missing',
  /** It is kept, but is not really a PDF or is too large to show in the note. */
  Unshowable = 'unshowable',
}
