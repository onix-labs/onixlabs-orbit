/**
 * An image to keep with the notes, such as one pasted into the editor, as a `data:` address.
 */
export interface AddAttachmentRequest {
  readonly fileName: string;
  readonly dataUrl: string;
}
