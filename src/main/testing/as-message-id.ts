import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';

/**
 * Brands a literal as a message id in a test.
 * @param value The literal.
 * @returns Returns the id.
 */
export function asMessageId(value: string): MailMessageId {
  if (!isMailMessageId(value)) {
    throw new Error(`${value} is not a message id.`);
  }
  return value;
}
