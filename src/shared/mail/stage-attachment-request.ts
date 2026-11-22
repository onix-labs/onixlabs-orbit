/**
 * A file the user added to a message, sent by the window as bytes it read itself (from a file it
 * was given by the file chooser, a drop or a paste), so no path ever crosses to the main process.
 */
export interface StageAttachmentRequest {
  readonly name: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
}
