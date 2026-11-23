import type { AccountId } from '../accounts/account-id';
import type { MailFolderId } from './mail-folder-id';

/**
 * A new folder in an account, at the top level or inside another.
 */
export interface CreateFolderRequest {
  readonly accountId: AccountId;
  readonly name: string;
  readonly parentId?: MailFolderId | undefined;
}
