import type { MailFolderId } from '@shared/mail/mail-folder-id';

/**
 * A label the user put on the open message, or took off it.
 */
export interface LabelChange {
  readonly folderId: MailFolderId;
  readonly isApplied: boolean;
}
