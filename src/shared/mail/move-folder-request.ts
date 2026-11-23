import type { MailFolderId } from './mail-folder-id';
import type { MailFolderRef } from './mail-folder-ref';

/**
 * One of the user's own folders moved inside another of the same account, or to the top level.
 */
export interface MoveFolderRequest {
  readonly folder: MailFolderRef;
  /** The folder it goes inside; left out for the top level. */
  readonly parentId?: MailFolderId | undefined;
}
