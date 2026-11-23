import type { MailFolderRef } from './mail-folder-ref';

/**
 * Asks for a page of older mail: in one folder, or in every inbox for the unified inbox.
 */
export interface LoadOlderRequest {
  readonly folder?: MailFolderRef | undefined;
}
