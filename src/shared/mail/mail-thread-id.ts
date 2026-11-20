import type { MailThreadIdBrand } from './mail-thread-id-brand';

/**
 * Identifies a conversation within one account (Graph's `conversationId`, Gmail's `threadId`).
 */
export type MailThreadId = string & MailThreadIdBrand;
