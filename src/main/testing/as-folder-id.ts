import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import type { MailFolderId } from '@shared/mail/mail-folder-id';

/**
 * Brands a literal as a folder id in a test.
 * @param value The literal.
 * @returns Returns the id.
 */
export function asFolderId(value: string): MailFolderId {
  if (!isMailFolderId(value)) {
    throw new Error(`${value} is not a folder id.`);
  }
  return value;
}
