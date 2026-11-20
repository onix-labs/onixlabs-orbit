import type { MailFolderId } from './mail-folder-id';
import type { MessageRef } from './message-ref';

/**
 * A request to move a message to another folder of the same account.
 */
export interface MoveMessageRequest extends MessageRef {
  readonly folderId: MailFolderId;
}
