import type { MailFolderId } from '@shared/mail/mail-folder-id';

/**
 * Which folders a message leaves and joins in one change: a move, an archive, a label added or
 * taken off. Outlook's messages are in one folder, so a move there leaves them all.
 */
export interface FolderChange {
  /** Leave every folder the message is in, before joining. */
  readonly leavesAll: boolean;
  readonly leaves: ReadonlyArray<MailFolderId>;
  readonly joins: ReadonlyArray<MailFolderId>;
}
