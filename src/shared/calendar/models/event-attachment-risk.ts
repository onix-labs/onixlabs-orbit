/**
 * Why an event's attachment was not opened.
 */
export enum EventAttachmentRisk {
  /** It is, or claims to be, a program or script: Orbit never opens those. */
  Dangerous = 'dangerous',
  /** Its name says one kind of file, its content another; it opens once the user confirms. */
  Mismatch = 'mismatch',
  /** It is larger than Orbit opens. */
  TooLarge = 'too-large',
}
