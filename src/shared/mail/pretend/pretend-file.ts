import type { MailAttachmentId } from '../mail-attachment-id';

/**
 * An attachment's content in the pretend inbox.
 */
export interface PretendFile {
  readonly id: MailAttachmentId;
  readonly name: string;
  readonly contentType: string;
  readonly content: string;
}
