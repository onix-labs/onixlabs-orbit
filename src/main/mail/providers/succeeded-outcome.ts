import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * A message a batch changed, with its id afterwards.
 */
export interface SucceededOutcome {
  readonly message: MailMessageSummary;
  readonly newId: MailMessageId;
}
