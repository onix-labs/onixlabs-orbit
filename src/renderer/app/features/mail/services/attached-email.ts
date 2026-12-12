import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * The email the reading pane shows (or is opening), as the assistant's "Ask" button attaches it to
 * a question. The main process reads the message itself, so its summary is enough.
 * @param message The message in the reading pane, if any.
 * @returns Returns the item to attach, or `undefined` when no message is open.
 */
export function attachedEmail(message: MailMessageSummary | undefined): AttachedItem | undefined {
  return message === undefined
    ? undefined
    : { kind: AttachmentKind.Email, id: message.id, accountId: message.accountId, title: message.subject };
}
