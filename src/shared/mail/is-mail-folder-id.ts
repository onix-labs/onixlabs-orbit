import type { MailFolderId } from './mail-folder-id';
import { providerIdPattern } from './provider-id-pattern';

/**
 * Checks that a value has the shape of a mail folder id.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isMailFolderId(value: unknown): value is MailFolderId {
  return typeof value === 'string' && providerIdPattern.test(value);
}
