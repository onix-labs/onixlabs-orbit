import type { MailThreadId } from './mail-thread-id';
import { providerIdPattern } from './provider-id-pattern';

/**
 * Checks that a value has the shape of a conversation id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isMailThreadId(value: unknown): value is MailThreadId {
  return typeof value === 'string' && providerIdPattern.test(value);
}
