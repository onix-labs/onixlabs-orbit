import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { MailMessage } from '@shared/mail/mail-message';

/**
 * The open email, as the assistant's "Ask" button attaches it to a question.
 * @param message The message in the reading pane, if any.
 * @returns Returns the item to attach, or `undefined` when no message is open.
 */
export function attachedEmail(message: MailMessage | undefined): AttachedItem | undefined {
  return message === undefined
    ? undefined
    : { kind: AttachmentKind.Email, id: message.id, accountId: message.accountId, title: message.subject };
}
