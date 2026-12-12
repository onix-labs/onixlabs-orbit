/**
 * A file to keep with the notes, such as one dropped on the editor, sent by the window as bytes it
 * read itself, so no path ever crosses to the main process.
 */
export interface AddFileAttachmentRequest {
  readonly fileName: string;
  readonly bytes: Uint8Array;
}
