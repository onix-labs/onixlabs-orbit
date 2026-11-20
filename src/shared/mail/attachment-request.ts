import type { MailAttachmentId } from './mail-attachment-id';
import type { MessageRef } from './message-ref';

/**
 * A request about one attachment of one message.
 */
export interface AttachmentRequest extends MessageRef {
  readonly attachmentId: MailAttachmentId;
}
