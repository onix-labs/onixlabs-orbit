import type { MailFolderId } from './mail-folder-id';
import type { MessageRef } from './message-ref';

/**
 * A request to move a message to another folder of the same account.
 */
export interface MoveMessageRequest extends MessageRef {
  readonly folderId: MailFolderId;
  /** The folder it is moved out of, where a message can be in several (Gmail); its first one otherwise. */
  readonly fromFolderId?: MailFolderId | undefined;
}
