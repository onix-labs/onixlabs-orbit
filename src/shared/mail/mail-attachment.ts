import type { MailAttachmentId } from './mail-attachment-id';

/**
 * A file attached to a message. Its content is fetched only when the user saves it.
 */
export interface MailAttachment {
  readonly id: MailAttachmentId;
  readonly name: string;
  readonly contentType: string;
  /** In bytes. */
  readonly size: number;
  /** Shown inside the body (a logo, a signature picture) rather than as a file. */
  readonly isInline: boolean;
  /** The name the body uses for it, as `cid:<contentId>`, for a picture shown in place. */
  readonly contentId?: string | undefined;
}
