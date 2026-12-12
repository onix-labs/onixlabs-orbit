import type { AccountId } from '../accounts/account-id';
import type { MailMessageId } from '../mail/mail-message-id';
import type { TodoSourceKind } from './todo-source-kind';

/**
 * The email a to-do was made from. The message's id can change when it is moved to another folder,
 * so its sender, subject and arrival are kept too, for Mail to find it again by.
 */
export interface MailTodoSource {
  readonly kind: TodoSourceKind.Mail;
  readonly accountId: AccountId;
  readonly messageId: MailMessageId;
  readonly subject: string;
  /** The sender's address. */
  readonly from: string;
  /** When it arrived, as an ISO 8601 date and time. */
  readonly receivedAt: string;
}
