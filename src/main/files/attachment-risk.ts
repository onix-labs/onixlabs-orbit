/**
 * Why opening an attachment needs the user's word first.
 */
export enum AttachmentRisk {
  /** It can run programs or install software (by its name, its type or its content). */
  Dangerous = 'dangerous',
  /** Its name says one kind of file, its content another. */
  Mismatch = 'mismatch',
}
