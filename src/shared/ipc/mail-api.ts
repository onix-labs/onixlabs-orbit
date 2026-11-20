import type { AttachmentRequest } from '../mail/attachment-request';
import type { FlagMessageRequest } from '../mail/flag-message-request';
import type { ListMessagesRequest } from '../mail/list-messages-request';
import type { MailChangeListener } from '../mail/mail-change-listener';
import type { MailFolder } from '../mail/mail-folder';
import type { MailMessage } from '../mail/mail-message';
import type { MailMessageId } from '../mail/mail-message-id';
import type { MailMessageSummary } from '../mail/mail-message-summary';
import type { MarkReadRequest } from '../mail/mark-read-request';
import type { MessageRef } from '../mail/message-ref';
import type { MoveMessageRequest } from '../mail/move-message-request';
import type { OutgoingMail } from '../mail/outgoing-mail';
import type { SavedAttachment } from '../mail/saved-attachment';
import type { SearchMailRequest } from '../mail/search-mail-request';
import type { SenderRequest } from '../mail/sender-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * Mail across every connected account. Message bodies are untrusted: the window sanitises HTML and
 * shows it in a sandboxed frame.
 */
export interface MailApi {
  listFolders(): Promise<ReadonlyArray<MailFolder>>;
  listMessages(request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>>;
  search(request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>>;
  getMessage(request: MessageRef): Promise<MailMessage>;
  markRead(request: MarkReadRequest): Promise<boolean>;
  flag(request: FlagMessageRequest): Promise<boolean>;
  move(request: MoveMessageRequest): Promise<MailMessageId>;
  archive(request: MessageRef): Promise<MailMessageId>;
  delete(request: MessageRef): Promise<boolean>;
  send(mail: OutgoingMail): Promise<boolean>;
  saveDraft(mail: OutgoingMail): Promise<MailMessageId>;
  saveAttachment(request: AttachmentRequest): Promise<SavedAttachment>;
  allowSenderImages(request: SenderRequest): Promise<boolean>;
  refresh(): Promise<boolean>;
  getUnreadCount(): Promise<number>;
  onChanged(listener: MailChangeListener): Unsubscribe;
}
