import type { MailMessageIdBrand } from './mail-message-id-brand';

/**
 * Identifies a message within one account, as the provider names it.
 */
export type MailMessageId = string & MailMessageIdBrand;
