import type { MailFolderId } from './mail-folder-id';
import type { MessageRef } from './message-ref';

/**
 * A request to put a label on a message, or take it off, where messages carry labels (Gmail).
 */
export interface SetLabelRequest extends MessageRef {
  readonly folderId: MailFolderId;
  readonly isApplied: boolean;
}
