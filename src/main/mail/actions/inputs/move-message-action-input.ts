import type { MailFolderRole } from '@shared/mail/mail-folder-role';

/**
 * The input of `mail.move-message`.
 */
export interface MoveMessageActionInput {
  readonly accountId: string;
  readonly messageId: string;
  readonly folderRole?: MailFolderRole | undefined;
  readonly folderId?: string | undefined;
}
