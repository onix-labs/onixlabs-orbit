/**
 * Starts keeping a file dropped on the event window; its bytes follow in pieces.
 */
export interface StageDroppedFileRequest {
  readonly name: string;
  /** The type the system gave; empty when it gave none. */
  readonly contentType: string;
  /** In bytes: the file is kept once this many have arrived. */
  readonly size: number;
}
