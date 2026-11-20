/**
 * An attachment's file.
 */
export interface AttachmentContent {
  readonly name: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
}
