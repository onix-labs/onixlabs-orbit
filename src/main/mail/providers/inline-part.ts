/**
 * A picture a message carries for its body to show in place, as the service gave it.
 */
export interface InlinePart {
  readonly contentId: string;
  readonly bytes: Uint8Array;
}
