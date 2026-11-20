import type { AccountId } from '../accounts/account-id';
import type { MailFolderId } from './mail-folder-id';

/**
 * One folder of one account.
 */
export interface MailFolderRef {
  readonly accountId: AccountId;
  readonly folderId: MailFolderId;
}
