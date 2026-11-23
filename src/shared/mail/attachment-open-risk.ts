/**
 * Why an attachment needs the user's word before it opens.
 */
export enum AttachmentOpenRisk {
  /** It can run programs or install software. */
  Dangerous = 'dangerous',
  /** Its name says one kind of file, its content another. */
  Mismatch = 'mismatch',
}
