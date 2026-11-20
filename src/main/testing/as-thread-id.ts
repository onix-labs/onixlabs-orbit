import { isMailThreadId } from '@shared/mail/is-mail-thread-id';
import type { MailThreadId } from '@shared/mail/mail-thread-id';

/**
 * Brands a literal as a conversation id in a test.
 * @param value The literal.
 * @returns Returns the id.
 */
export function asThreadId(value: string): MailThreadId {
  if (!isMailThreadId(value)) {
    throw new Error(`${value} is not a conversation id.`);
  }
  return value;
}
