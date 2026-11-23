import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import type { MailFolderId } from '@shared/mail/mail-folder-id';

/**
 * One of Orbit's own fixed folder ids for Gmail, checked to have a folder id's shape.
 * @param value The id.
 * @returns Returns it as a folder id.
 */
export function asGmailFolderId(value: string): MailFolderId {
  if (!isMailFolderId(value)) {
    throw new Error(`${value} is not a folder id.`);
  }
  return value;
}
