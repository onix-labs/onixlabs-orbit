import type { MailFolderRef } from './mail-folder-ref';

/**
 * A request for the newest messages in a folder, or across every account's inbox.
 */
export interface ListMessagesRequest {
  /** The folder; left out for the unified inbox. */
  readonly folder?: MailFolderRef | undefined;
  readonly limit: number;
}
