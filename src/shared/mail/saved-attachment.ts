/**
 * Where a saved attachment went.
 */
export interface SavedAttachment {
  /** The file's name in the Downloads folder, which may differ from the attachment's to avoid overwriting. */
  readonly fileName: string;
}
