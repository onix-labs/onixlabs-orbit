/**
 * A file going out with a message, read from where the user's window staged it.
 */
export interface OutgoingAttachment {
  /** Made safe when it was staged. */
  readonly name: string;
  /** Checked to be a plain `type/subtype` when it was staged. */
  readonly contentType: string;
  readonly bytes: Uint8Array;
  /** Set for a picture shown inside the body, which refers to it as `cid:<contentId>`. */
  readonly contentId?: string | undefined;
}
