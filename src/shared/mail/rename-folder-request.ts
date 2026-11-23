import type { MailFolderRef } from './mail-folder-ref';

/**
 * A new name for one of the user's own folders.
 */
export interface RenameFolderRequest {
  readonly folder: MailFolderRef;
  readonly name: string;
}
