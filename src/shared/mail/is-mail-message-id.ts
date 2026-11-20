import type { MailMessageId } from './mail-message-id';
import { providerIdPattern } from './provider-id-pattern';

/**
 * Checks that a value has the shape of a mail message id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isMailMessageId(value: unknown): value is MailMessageId {
  return typeof value === 'string' && providerIdPattern.test(value);
}
