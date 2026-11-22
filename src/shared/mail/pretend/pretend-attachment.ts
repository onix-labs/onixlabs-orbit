/**
 * A file a message sent through the pretend inbox carries.
 */
export interface PretendAttachment {
  readonly name: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
  readonly contentId?: string | undefined;
}
