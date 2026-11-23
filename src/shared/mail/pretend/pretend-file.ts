import type { MailAttachmentId } from '../mail-attachment-id';

/**
 * An attachment's content in the pretend inbox.
 */
export interface PretendFile {
  readonly id: MailAttachmentId;
  readonly name: string;
  readonly contentType: string;
  readonly content: string;
  /** The file's bytes, for one a message sent from Orbit carried; `content` is then empty. */
  readonly bytes?: Uint8Array | undefined;
  /** For a picture shown inside the body, which refers to it as `cid:<contentId>`. */
  readonly contentId?: string | undefined;
}
