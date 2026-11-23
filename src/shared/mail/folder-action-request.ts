import type { FolderAction } from './folder-action';
import type { MailFolderRef } from './mail-folder-ref';

/**
 * Something done to every message in one folder.
 */
export interface FolderActionRequest {
  readonly folder: MailFolderRef;
  readonly action: FolderAction;
}
