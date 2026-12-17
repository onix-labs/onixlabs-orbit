/**
 * How saving a copy of an event's attachment went.
 */
export interface SaveAttachmentResult {
  /** False when the user cancelled, or the file was too large. */
  readonly isSaved: boolean;
  /** The file is larger than Orbit fetches. */
  readonly isTooLarge?: boolean | undefined;
}
