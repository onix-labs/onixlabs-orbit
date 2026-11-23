import type { MailAttachmentId } from './mail-attachment-id';
import type { MessageRef } from './message-ref';

/**
 * A request about one attachment of one message.
 */
export interface AttachmentRequest extends MessageRef {
  readonly attachmentId: MailAttachmentId;
  /** The window's own id for fetching it, to follow its progress and cancel it. */
  readonly transferId?: string | undefined;
}
