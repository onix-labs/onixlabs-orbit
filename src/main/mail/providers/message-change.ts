import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * Changes one message at its service, answering its id afterwards.
 */
export type MessageChange = (message: MailMessageSummary) => Promise<MailMessageId>;
