import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * What a batch did to one message.
 */
export interface BatchOutcome {
  readonly message: MailMessageSummary;
  /** Its id afterwards, or `undefined` when the service refused this one. */
  readonly newId: MailMessageId | undefined;
}
