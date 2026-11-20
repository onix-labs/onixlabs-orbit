import type { MailFolderRole } from '@shared/mail/mail-folder-role';

/**
 * The input of `mail.list-messages`.
 */
export interface ListMessagesActionInput {
  readonly accountId?: string | undefined;
  readonly folderRole: MailFolderRole;
  readonly unreadOnly: boolean;
  readonly limit: number;
}
