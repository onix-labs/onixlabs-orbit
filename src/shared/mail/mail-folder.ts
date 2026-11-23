import type { AccountId } from '../accounts/account-id';
import type { MailFolderId } from './mail-folder-id';
import type { MailFolderRole } from './mail-folder-role';

/**
 * A folder in one account, with its counts.
 */
export interface MailFolder {
  readonly accountId: AccountId;
  readonly id: MailFolderId;
  readonly name: string;
  readonly role: MailFolderRole;
  readonly unreadCount: number;
  readonly totalCount: number;
  /** The folder it sits in; left out at the top level. */
  readonly parentId?: MailFolderId | undefined;
}
